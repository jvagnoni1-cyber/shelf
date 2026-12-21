#!/usr/bin/env node
// Imports cast, crew and alternate posters from The Movie Database (TMDB) into
// app/people-credits.json.
//
//   TMDB_API_KEY=your_key node scripts/import-tmdb.mjs            # all films not yet imported
//   TMDB_API_KEY=your_key node scripts/import-tmdb.mjs --limit 50 # a small trial run
//   TMDB_API_KEY=your_key node scripts/import-tmdb.mjs --refresh  # re-fetch films already imported
//
// Films imported before posters were added get their posters on the next run,
// without fetching their credits again.
//
// A free key (or v4 read-access token) comes from https://www.themoviedb.org/settings/api
// Films that do not match exactly on title and year (within one year) are listed in
// scripts/tmdb-unmatched.json for manual review instead of being guessed.
//
// This product uses the TMDB API but is not endorsed or certified by TMDB.

import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath, pathToFileURL } from "node:url";
import ts from "typescript";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const CREDITS_PATH = path.join(ROOT, "app", "people-credits.json");
const UNMATCHED_PATH = path.join(ROOT, "scripts", "tmdb-unmatched.json");
const OVERRIDES_PATH = path.join(ROOT, "scripts", "tmdb-overrides.json");
const API = "https://api.themoviedb.org/3";
const CAST_LIMIT = 15;
const POSTER_LIMIT = 8;
const CHECKPOINT_EVERY = 25;
const MIN_INTERVAL_MS = 260; // TMDB allows roughly 40 requests every 10 seconds.
const ATTRIBUTION = "This product uses the TMDB API but is not endorsed or certified by TMDB.";
const CREW_JOBS = new Set([
  "Director", "Producer", "Executive Producer", "Screenplay", "Writer", "Story",
  "Director of Photography", "Original Music Composer",
]);

// Load a TypeScript module from the project without a bundler. The same approach
// tests/archive-update.test.mjs uses, so the importer always sees the app's own
// film list and the app's own filmKey function.
export function loadModule(file, cache = new Map()) {
  if (cache.has(file)) return cache.get(file).exports;
  const source = fs.readFileSync(file, "utf8");
  const js = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true },
  }).outputText;
  const mod = { exports: {} };
  cache.set(file, mod);
  const dir = path.dirname(file);
  const req = (spec) => {
    const target = path.resolve(dir, spec);
    if (spec.endsWith(".json")) return JSON.parse(fs.readFileSync(target, "utf8"));
    return loadModule(target.endsWith(".ts") ? target : `${target}.ts`, cache);
  };
  vm.runInNewContext(js, { exports: mod.exports, module: mod, require: req, crypto: globalThis.crypto, TextEncoder, console, btoa, URL, URLSearchParams, Request, Response, Headers });
  return mod.exports;
}

export function normaliseForMatch(value) {
  return String(value || "")
    .replace(/½/g, " 1/2")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

// "The Mirror" and "Mirror" are the same film; a leading article is optional.
// British spellings and "&" are folded so "Colour" matches TMDB's "Color".
function withoutArticle(value) {
  return normaliseForMatch(String(value || "").replace(/&/g, " and "))
    .replace(/^(the|a|an) /, "")
    .replace(/our(s?)\b/g, "or$1")
    .replace(/\band\b/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

// Search queries to try in turn: the title, then without a bracketed
// original title ("The Hunt (Jagten)") and without an edition suffix
// ("Blade Runner: The Final Cut").
export function searchQueries(title) {
  const queries = [title];
  const add = (value) => {
    const trimmed = value.trim();
    if (trimmed && !queries.includes(trimmed)) queries.push(trimmed);
  };
  add(title.replace(/\s*\([^)]*\)\s*/g, " "));
  add(title.replace(/\s*[:\-–]\s*(the\s+)?(final|director'?s|extended|special|ultimate)\b.*$/i, ""));
  if (/our(s?)\b/i.test(title)) add(title.replace(/our(s?)\b/gi, "or$1"));
  return queries;
}

// Exact title match (against English and original titles) with a release year
// within one year of the catalogue year. Closest year wins, then popularity.
export function pickMatch(results, title, year) {
  const wanted = normaliseForMatch(title);
  const wantedLoose = withoutArticle(title);
  const candidates = (results ?? [])
    .map((result) => {
      const releaseYear = Number(String(result.release_date || "").slice(0, 4));
      const titleMatch = [result.title, result.original_title].some((candidate) => normaliseForMatch(candidate) === wanted || withoutArticle(candidate) === wantedLoose);
      const yearGap = releaseYear ? Math.abs(releaseYear - year) : Infinity;
      return { result, titleMatch, yearGap };
    })
    .filter((candidate) => candidate.titleMatch && candidate.yearGap <= 1)
    .sort((a, b) => a.yearGap - b.yearGap || (b.result.popularity || 0) - (a.result.popularity || 0));
  return candidates[0]?.result ?? null;
}

export function summariseCredits(raw) {
  const cast = (raw.cast ?? [])
    .filter((member) => member.name)
    .sort((a, b) => (a.order ?? 999) - (b.order ?? 999))
    .slice(0, CAST_LIMIT)
    .map((member) => ({ name: member.name, tmdbId: member.id, character: member.character || "", order: member.order ?? 999 }));
  const crew = (raw.crew ?? [])
    .filter((member) => member.name && CREW_JOBS.has(member.job))
    .map((member) => ({ name: member.name, tmdbId: member.id, job: member.job, department: member.department || "" }));
  return { cast, crew };
}

// Best-voted posters first. Only the file path is stored; the app builds the
// image address, so the size can change later without a re-import.
export function summarisePosters(raw) {
  return (raw?.posters ?? [])
    .filter((poster) => typeof poster.file_path === "string" && poster.file_path.startsWith("/"))
    .sort((a, b) => (b.vote_average ?? 0) - (a.vote_average ?? 0) || (b.vote_count ?? 0) - (a.vote_count ?? 0))
    .slice(0, POSTER_LIMIT)
    .map((poster) => poster.file_path);
}

// TMDB's primary release year can differ by one from the library's year
// (Casablanca is 1943 there), so a year-filtered search is followed by an
// unfiltered one; pickMatch still requires the year to be within one.
// Hand-checked ids (scripts/tmdb-overrides.json) win over searching.
function readOverrides() {
  try {
    return JSON.parse(fs.readFileSync(OVERRIDES_PATH, "utf8"));
  } catch {
    return {};
  }
}

async function findMatch(tmdb, film, overrideId) {
  if (Number.isInteger(overrideId)) return { id: overrideId };
  for (const query of searchQueries(film.title)) {
    for (const filter of [{ primary_release_year: film.year }, {}]) {
      const search = await tmdb.get("/search/movie", { query, ...filter, include_adult: false, language: "en-US" });
      const match = pickMatch(search.results, film.title, film.year) ?? pickMatch(search.results, query, film.year);
      if (match) return match;
    }
  }
  return null;
}

async function fetchPosters(tmdb, tmdbId) {
  // English posters and textless ones ("null"), which suit any language.
  const raw = await tmdb.get(`/movie/${tmdbId}/images`, { include_image_language: "en,null" });
  return summarisePosters(raw);
}

// v4 read-access tokens are JWTs and go in a header; v3 keys go in the query string.
export function createClient({ apiKey, fetchImpl = fetch, sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms)) }) {
  const isToken = apiKey.startsWith("eyJ");
  let lastRequest = 0;
  async function get(pathname, params = {}) {
    const wait = lastRequest + MIN_INTERVAL_MS - Date.now();
    if (wait > 0) await sleep(wait);
    lastRequest = Date.now();
    const url = new URL(API + pathname);
    for (const [name, value] of Object.entries(params)) url.searchParams.set(name, String(value));
    if (!isToken) url.searchParams.set("api_key", apiKey);
    const headers = { accept: "application/json", ...(isToken ? { authorization: `Bearer ${apiKey}` } : {}) };
    for (let attempt = 1; attempt <= 4; attempt += 1) {
      const response = await fetchImpl(url, { headers });
      if (response.status === 429) {
        await sleep(Number(response.headers.get("retry-after") || 2) * 1000);
        continue;
      }
      if (!response.ok) throw new Error(`TMDB responded ${response.status} for ${pathname}`);
      return response.json();
    }
    throw new Error(`TMDB rate limit did not clear for ${pathname}`);
  }
  return { get };
}

function writeJson(file, data) {
  const temp = `${file}.tmp`;
  fs.writeFileSync(temp, `${JSON.stringify(data, null, 2)}\n`);
  fs.renameSync(temp, file);
}

function parseArgs(argv) {
  const args = { limit: Infinity, refresh: false };
  for (let index = 0; index < argv.length; index += 1) {
    if (argv[index] === "--limit") args.limit = Number(argv[++index]);
    if (argv[index] === "--refresh") args.refresh = true;
  }
  return args;
}

export async function main(argv, { client, library = null, credits = null } = {}) {
  const args = parseArgs(argv);
  const apiKey = process.env.TMDB_API_KEY;
  if (!client && !apiKey) {
    console.error("Set TMDB_API_KEY first. A free key is available at https://www.themoviedb.org/settings/api");
    process.exitCode = 1;
    return;
  }
  const films = library ?? loadModule(path.join(ROOT, "app", "film-library.ts")).FILM_LIBRARY;
  const { filmKey } = loadModule(path.join(ROOT, "lib", "film-keys.ts"));
  const out = credits ?? JSON.parse(fs.readFileSync(CREDITS_PATH, "utf8"));
  out.films ??= {};
  const tmdb = client ?? createClient({ apiKey });
  const unmatched = [];
  const overrides = readOverrides();
  let imported = 0;
  let processed = 0;

  for (const film of films) {
    if (processed >= args.limit) break;
    const key = filmKey(film.title, film.year);
    const existing = out.films[key];
    if (existing && !args.refresh && Array.isArray(existing.posters)) continue;
    processed += 1;
    try {
      if (existing && !args.refresh && existing.tmdbId) {
        existing.posters = await fetchPosters(tmdb, existing.tmdbId);
        imported += 1;
        if (imported % CHECKPOINT_EVERY === 0) writeJson(CREDITS_PATH, { ...out, source: "TMDB", attribution: ATTRIBUTION, generatedAt: new Date().toISOString() });
        continue;
      }
      const match = await findMatch(tmdb, film, overrides[key]);
      if (!match) {
        unmatched.push({ key, title: film.title, year: film.year, director: film.director });
        continue;
      }
      const raw = await tmdb.get(`/movie/${match.id}/credits`, { language: "en-US" });
      const posters = await fetchPosters(tmdb, match.id);
      out.films[key] = { tmdbId: match.id, ...summariseCredits(raw), posters };
      imported += 1;
    } catch (error) {
      console.error(`Stopped at "${film.title}": ${error.message}`);
      break;
    }
    if (imported % CHECKPOINT_EVERY === 0 && imported > 0) writeJson(CREDITS_PATH, { ...out, source: "TMDB", attribution: ATTRIBUTION, generatedAt: new Date().toISOString() });
    if (processed % 100 === 0) console.log(`${processed} films processed, ${imported} imported, ${unmatched.length} unmatched`);
  }

  out.source = "TMDB";
  out.attribution = ATTRIBUTION;
  out.generatedAt = new Date().toISOString();
  if (!credits) {
    writeJson(CREDITS_PATH, out);
    writeJson(UNMATCHED_PATH, unmatched);
  }
  console.log(`Done. ${imported} films imported, ${unmatched.length} unmatched (see scripts/tmdb-unmatched.json), ${Object.keys(out.films).length} films in total.`);
  return { imported, unmatched };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main(process.argv.slice(2)).catch((error) => {
    console.error(error);
    process.exitCode = 1;
  });
}
