#!/usr/bin/env node
// Adds every well-known film that has a disc release to the film library.
//
//   TMDB_API_KEY=your_key NODE_USE_ENV_PROXY=1 node scripts/expand-library.mjs
//   ... --min-votes 300   (default) TMDB vote count a film needs
//   ... --limit 40        a small trial run
//
// 1. Lists TMDB films with at least --min-votes votes, year by year (TMDB's
//    discover endpoint stops at 500 pages, so one big query would miss films).
// 2. Skips films already in the library (by TMDB id, or by title and year).
// 3. Fetches each new film's details, credits and release dates in one request
//    and keeps it only if it is likely on disc (likelyOnDisc below): TMDB
//    lists a physical release, or it predates streaming-only films, or it had
//    a proper cinema run first. Streaming-only films, such as Train Dreams,
//    and short films are left out. Formats named in the release notes (4K, Blu-ray, DVD,
//    Criterion) are kept as "discs".
// 4. Saves one poster per film as WebP in public/posters.
// 5. Appends the films to app/film-expansion-3.json, adds their cast and crew
//    to app/people-credits.json and rebuilds the credit shards in public/data.
//
// Responses are cached in --cache (default .tmdb-cache, git-ignored), so a
// stopped run picks up where it left off.
//
// This product uses the TMDB API but is not endorsed or certified by TMDB.

import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import sharp from "sharp";
import { loadModule, summariseCredits } from "./import-tmdb.mjs";
import { writeCreditShards, readSlimCredits } from "./credit-shards.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const API = "https://api.themoviedb.org/3";
const IMAGE_BASE = "https://image.tmdb.org/t/p";
const EXPANSION_PATH = path.join(ROOT, "app", "film-expansion-3.json");
const CREDITS_PATH = path.join(ROOT, "app", "people-credits.json");
// TMDB ids always added, whatever their vote count or release data: films on
// disc that the automatic rules miss.
const INCLUDES_PATH = path.join(ROOT, "scripts", "library-includes.json");
const CONCURRENCY = 8;
const MIN_INTERVAL_MS = 22; // about 45 requests a second, under TMDB's limit
const FIRST_YEAR = 1902;

const GENRE_NAMES = { "Science Fiction": "Sci-Fi", "TV Movie": "Drama" };
const NOT_A_DISC = /^(vhs|laser ?disc|ld|umd|vcd|video ?cd|betamax|digital|vod|streaming)$/i;

// True when TMDB lists a release on disc. An empty note counts (most physical
// entries have none); a note that names only tape or LaserDisc does not.
export function hasDiscRelease(releaseDates) {
  for (const country of releaseDates?.results ?? []) {
    for (const release of country.release_dates ?? []) {
      if (release.type !== 5) continue;
      const parts = String(release.note || "").split(/[\/,&+]|\band\b/i).map((part) => part.trim()).filter(Boolean);
      if (!parts.length || parts.some((part) => !NOT_A_DISC.test(part))) return true;
    }
  }
  return false;
}

// TMDB has no disc entry for many older studio films, so a film also counts
// when it is from before streaming-only films (2012 or earlier), or when it
// played in cinemas more than 45 days before any digital release. Streaming
// films (Train Dreams, Bird Box) reach the service within days of a short
// cinema run, or skip cinemas altogether, so they stay out.
const STREAMING_ERA = 2013;
const CINEMA_WINDOW_DAYS = 45;
// A film still in cinemas is not on disc yet: without a listed disc release
// it needs to be out this long (a typical cinema-to-disc window).
const DISC_WAIT_DAYS = 90;
export function likelyOnDisc(releaseDates, year, now = Date.now()) {
  if (hasDiscRelease(releaseDates)) return true;
  if (year && year < STREAMING_ERA) return true;
  let cinema = null;
  let digital = null;
  for (const country of releaseDates?.results ?? []) {
    for (const release of country.release_dates ?? []) {
      const time = Date.parse(release.release_date);
      if (Number.isNaN(time)) continue;
      if (release.type === 2 || release.type === 3) cinema = cinema === null ? time : Math.min(cinema, time);
      if (release.type === 4) digital = digital === null ? time : Math.min(digital, time);
    }
  }
  if (cinema === null) return false;
  if ((now - cinema) / 86400000 < DISC_WAIT_DAYS) return false;
  return digital === null || (digital - cinema) / 86400000 > CINEMA_WINDOW_DAYS;
}

// Formats named in the physical release notes, in a fixed order.
export function discFormats(releaseDates) {
  const found = new Set();
  for (const country of releaseDates?.results ?? []) {
    for (const release of country.release_dates ?? []) {
      if (release.type !== 5) continue;
      const note = String(release.note || "");
      if (/criterion/i.test(note)) found.add("Criterion");
      if (/\b4k\b|uhd|ultra ?hd/i.test(note)) found.add("4K");
      if (/blu[ -]?ray|\bbd\b/i.test(note)) found.add("Blu-ray");
      if (/dvd/i.test(note)) found.add("DVD");
    }
  }
  return ["Criterion", "4K", "Blu-ray", "DVD"].filter((format) => found.has(format));
}

// "Joel Coen" + "Ethan Coen" -> "Joel Coen and Ethan Coen" (splitDirectors in
// lib/people.ts reads it back as two people).
export function directorLine(crew = []) {
  const names = [];
  for (const member of crew) if (member.job === "Director" && member.name && !names.includes(member.name)) names.push(member.name);
  return names.join(" and ");
}

export function genreFor(genres = []) {
  const name = genres[0]?.name;
  return name ? GENRE_NAMES[name] ?? name : "Drama";
}

export function localPosterPath(source) {
  return `/posters/${crypto.createHash("sha1").update(source).digest("hex").slice(0, 16)}.webp`;
}

function parseArgs(argv) {
  const args = { minVotes: 300, limit: Infinity, cache: path.join(ROOT, ".tmdb-cache") };
  for (let index = 0; index < argv.length; index += 1) {
    if (argv[index] === "--min-votes") args.minVotes = Number(argv[++index]);
    else if (argv[index] === "--limit") args.limit = Number(argv[++index]);
    else if (argv[index] === "--cache") args.cache = path.resolve(argv[++index]);
  }
  return args;
}

let lastRequest = 0;
async function throttle() {
  const wait = lastRequest + MIN_INTERVAL_MS - Date.now();
  lastRequest = Math.max(Date.now(), lastRequest + MIN_INTERVAL_MS);
  if (wait > 0) await new Promise((resolve) => setTimeout(resolve, wait));
}

async function tmdb(apiKey, route, params = {}) {
  const url = new URL(`${API}${route}`);
  const isToken = apiKey.startsWith("eyJ");
  if (!isToken) url.searchParams.set("api_key", apiKey);
  for (const [name, value] of Object.entries(params)) url.searchParams.set(name, String(value));
  for (let attempt = 1; attempt <= 5; attempt += 1) {
    await throttle();
    try {
      const response = await fetch(url, { headers: isToken ? { Authorization: `Bearer ${apiKey}` } : {} });
      if (response.status === 404) return null;
      if (response.status === 429) throw new Error("rate limited");
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      return await response.json();
    } catch (error) {
      if (attempt === 5) throw new Error(`${route}: ${error.message}`);
      await new Promise((resolve) => setTimeout(resolve, attempt * 2000));
    }
  }
  return null;
}

async function runPool(items, worker, label) {
  let next = 0;
  let done = 0;
  await Promise.all(Array.from({ length: CONCURRENCY }, async () => {
    while (next < items.length) {
      const item = items[next++];
      await worker(item);
      done += 1;
      if (done % 500 === 0) console.log(`${label}: ${done} of ${items.length}`);
    }
  }));
}

async function savePoster(file) {
  const target = path.join(ROOT, "public", localPosterPath(file));
  if (fs.existsSync(target)) return true;
  for (let attempt = 1; attempt <= 3; attempt += 1) {
    try {
      const response = await fetch(`${IMAGE_BASE}/w342${file}`);
      if (response.status === 404) return false;
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const output = await sharp(Buffer.from(await response.arrayBuffer())).resize({ width: 342, withoutEnlargement: true }).webp({ quality: 74 }).toBuffer();
      fs.writeFileSync(`${target}.tmp`, output);
      fs.renameSync(`${target}.tmp`, target);
      return true;
    } catch (error) {
      if (attempt === 3) {
        console.error(`Could not fetch poster ${file}: ${error.message}`);
        return false;
      }
      await new Promise((resolve) => setTimeout(resolve, attempt * 1500));
    }
  }
  return false;
}

function writeFile(file, text) {
  fs.writeFileSync(`${file}.tmp`, text);
  fs.renameSync(`${file}.tmp`, file);
}

export async function main(argv) {
  const args = parseArgs(argv);
  const apiKey = process.env.TMDB_API_KEY;
  if (!apiKey) {
    console.error("Set TMDB_API_KEY first. A free key is available at https://www.themoviedb.org/settings/api");
    process.exit(1);
  }
  fs.mkdirSync(path.join(args.cache, "movie"), { recursive: true });
  const { FILM_LIBRARY } = loadModule(path.join(ROOT, "app", "film-library.ts"));
  const { filmKey } = loadModule(path.join(ROOT, "lib", "film-keys.ts"));
  const credits = JSON.parse(fs.readFileSync(CREDITS_PATH, "utf8"));
  const expansion = fs.existsSync(EXPANSION_PATH) ? JSON.parse(fs.readFileSync(EXPANSION_PATH, "utf8")) : [];
  const forced = new Set(fs.existsSync(INCLUDES_PATH) ? JSON.parse(fs.readFileSync(INCLUDES_PATH, "utf8")).ids.map(Number) : []);

  // Re-check films added on earlier runs (from the cache), so a rule change
  // or a film that turns out to be a short is applied to them too.
  const shortCachePath = path.join(args.cache, `shorts-${args.minVotes}.json`);
  const knownShorts = new Set(fs.existsSync(shortCachePath) ? JSON.parse(fs.readFileSync(shortCachePath, "utf8")) : []);
  const pruned = [];
  for (let index = expansion.length - 1; index >= 0; index -= 1) {
    const film = expansion[index];
    const key = filmKey(film.title, film.year);
    const id = credits.films[key]?.tmdbId;
    const file = id ? path.join(args.cache, "movie", `${id}.json`) : null;
    if (!file || !fs.existsSync(file) || forced.has(Number(id))) continue;
    const data = JSON.parse(fs.readFileSync(file, "utf8"));
    if (knownShorts.has(Number(id)) || !likelyOnDisc(data.release_dates, film.year)) {
      pruned.push(`${film.title} (${film.year})`);
      expansion.splice(index, 1);
      delete credits.films[key];
    }
  }
  if (pruned.length) console.log(`Removed ${pruned.length} films no longer passing the checks: ${pruned.join("; ")}`);

  const knownIds = new Set(Object.values(credits.films).map((film) => String(film.tmdbId ?? "")).filter(Boolean));
  const knownKeys = new Set(FILM_LIBRARY.map((film) => filmKey(film.title, film.year)));

  // 1. Candidates, year by year.
  const discoverCache = path.join(args.cache, `discover-${args.minVotes}.json`);
  let candidates;
  if (fs.existsSync(discoverCache)) {
    candidates = JSON.parse(fs.readFileSync(discoverCache, "utf8"));
  } else {
    const byId = new Map();
    const lastYear = new Date().getFullYear();
    for (let year = FIRST_YEAR; year <= lastYear; year += 1) {
      for (let page = 1; page <= 500; page += 1) {
        const data = await tmdb(apiKey, "/discover/movie", { "vote_count.gte": args.minVotes, primary_release_year: year, include_adult: false, sort_by: "vote_count.desc", page });
        for (const film of data?.results ?? []) byId.set(film.id, { id: film.id, title: film.title, votes: film.vote_count });
        if (!data || page >= data.total_pages) break;
      }
    }
    candidates = [...byId.values()].sort((a, b) => b.votes - a.votes);
    writeFile(discoverCache, JSON.stringify(candidates));
  }
  // Short films (40 minutes or less) are left out.
  const shortCache = shortCachePath;
  let shortList;
  if (fs.existsSync(shortCache)) shortList = JSON.parse(fs.readFileSync(shortCache, "utf8"));
  else {
    shortList = [];
    for (let page = 1; page <= 500; page += 1) {
      const data = await tmdb(apiKey, "/discover/movie", { "vote_count.gte": args.minVotes, "with_runtime.lte": 40, include_adult: false, page });
      for (const film of data?.results ?? []) shortList.push(film.id);
      if (!data || page >= data.total_pages) break;
    }
    writeFile(shortCache, JSON.stringify(shortList));
  }
  const shortIds = new Set(shortList);

  for (const id of forced) if (!candidates.some((film) => film.id === id)) candidates.unshift({ id, title: "", votes: Infinity });
  const fresh = candidates.filter((film) => !knownIds.has(String(film.id))).slice(0, args.limit);
  console.log(`${candidates.length} films with ${args.minVotes}+ votes; ${fresh.length} not yet in the library`);

  // 2. Details, credits and release dates.
  const details = new Map();
  await runPool(fresh, async (film) => {
    const file = path.join(args.cache, "movie", `${film.id}.json`);
    let data;
    if (fs.existsSync(file)) data = JSON.parse(fs.readFileSync(file, "utf8"));
    else {
      data = await tmdb(apiKey, `/movie/${film.id}`, { append_to_response: "credits,release_dates" });
      if (!data) return;
      // Keep only what is used, so the cache stays small.
      const summary = summariseCredits(data.credits ?? {});
      const credits = {
        cast: summary.cast.map(({ name, tmdbId, character, order }) => ({ name, id: tmdbId, character, order })),
        crew: summary.crew.map(({ name, tmdbId, job, department }) => ({ name, id: tmdbId, job, department })),
      };
      const slim = { id: data.id, title: data.title, release_date: data.release_date, genres: data.genres, poster_path: data.poster_path, adult: data.adult, credits, release_dates: data.release_dates };
      fs.writeFileSync(file, JSON.stringify(slim));
      data = slim;
    }
    details.set(film.id, data);
  }, "details");

  // 3. Keep films on disc, not already in the library.
  const added = [];
  const skipped = { short: 0, noDisc: 0, noDate: 0, duplicate: 0, noPoster: 0 };
  for (const film of fresh) {
    const data = details.get(film.id);
    if (!data || data.adult) continue;
    const year = Number(String(data.release_date || "").slice(0, 4));
    if (!year) { skipped.noDate += 1; continue; }
    if (!forced.has(film.id) && shortIds.has(film.id)) { skipped.short += 1; continue; }
    if (!forced.has(film.id) && !likelyOnDisc(data.release_dates, year)) { skipped.noDisc += 1; continue; }
    const key = filmKey(data.title, year);
    if (knownKeys.has(key)) { skipped.duplicate += 1; continue; }
    if (!data.poster_path) { skipped.noPoster += 1; continue; }
    knownKeys.add(key);
    added.push({ data, key, year });
  }
  console.log(`Keeping ${added.length}; left out: ${JSON.stringify(skipped)}`);

  // 4. Posters.
  const saved = new Set();
  await runPool(added, async (entry) => { if (await savePoster(entry.data.poster_path)) saved.add(entry.key); }, "posters");

  // 5. Library, credits and shards.
  for (const { data, key, year } of added) {
    if (!saved.has(key)) continue;
    const summary = summariseCredits(data.credits ?? {});
    const record = {
      title: data.title,
      year,
      director: directorLine(summary.crew) || "Unknown",
      genre: genreFor(data.genres),
      artworkUrl: localPosterPath(data.poster_path),
    };
    const discs = discFormats(data.release_dates);
    if (discs.length) record.discs = discs;
    expansion.push(record);
    credits.films[key] = { tmdbId: String(data.id), ...summary, posters: [] };
  }
  writeFile(EXPANSION_PATH, `${JSON.stringify(expansion, null, 0).replace(/\},\{/g, "},\n{")}\n`);
  writeFile(CREDITS_PATH, `${JSON.stringify({ ...credits, generatedAt: new Date().toISOString() }, null, 2)}\n`);
  console.log(`Added ${saved.size} films (library expansion now ${expansion.length})`);

  if (Number.isFinite(args.limit)) {
    console.log("Trial run: shards not rebuilt.");
    return;
  }
  const { FILM_LIBRARY: library } = loadModule(path.join(ROOT, "app", "film-library.ts"));
  const slim = readSlimCredits();
  for (const film of library) {
    const key = filmKey(film.title, film.year);
    if (slim.films[key]) continue;
    const entry = credits.films[key];
    if (entry) slim.films[key] = { cast: entry.cast.map(({ name, character }) => (character ? { name, character } : { name })), crew: entry.crew.map(({ name, job }) => ({ name, job })), posters: [] };
  }
  const stats = writeCreditShards(library, slim, filmKey);
  console.log(`Credit shards written: ${JSON.stringify(stats)}`);
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  main(process.argv.slice(2)).catch((error) => {
    console.error(error);
    process.exit(1);
  });
}
