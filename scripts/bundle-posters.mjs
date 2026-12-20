#!/usr/bin/env node
// Downloads every film's posters into public/posters so the app is
// self-contained: no poster is ever loaded from another site.
//
//   node scripts/bundle-posters.mjs            # after scripts/import-tmdb.mjs
//   node scripts/bundle-posters.mjs --limit 20 # a small trial run
//
// For each film in the library:
//   - default poster: an already-bundled /posters/ file is kept; otherwise the
//     library's TMDB poster, otherwise TMDB's best-voted poster.
//   - up to ALTERNATES more posters from TMDB's list, for the poster picker.
//     TMDB often holds near-identical copies of one design (re-uploads,
//     crops, a different title block), so each candidate is compared with a
//     visual fingerprint and skipped if it looks like one already chosen.
// Images are saved as WebP. Existing files are skipped, so a stopped run can be
// resumed. Then:
//   - external poster URLs in app/film-library.ts, app/film-expansion*.json and
//     app/additional-covers.json are replaced with the local paths, and films
//     that had no poster get one in app/additional-covers.json;
//   - data/credits.json and the shards in public/data/films and public/data/people
//     are written (scripts/credit-shards.mjs): the cast, crew and local alternate
//     posters the app fetches when a film or person page is first opened.
//
// image.tmdb.org needs no key. Behind a proxy, run with NODE_USE_ENV_PROXY=1.

import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import sharp from "sharp";
import { loadModule } from "./import-tmdb.mjs";
import { SLIM_PATH, writeCreditShards } from "./credit-shards.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const POSTER_DIR = path.join(ROOT, "public", "posters");
const DATA_DIR = path.join(ROOT, "public", "data");
const CREDITS_IN = path.join(ROOT, "app", "people-credits.json");
const COVERS_PATH = path.join(ROOT, "app", "additional-covers.json");
const LIBRARY_SOURCES = ["film-library.ts", "film-expansion.json", "film-expansion-2.json", "film-expansion-3.json", "additional-covers.json"].map((name) => path.join(ROOT, "app", name));
const IMAGE_BASE = "https://image.tmdb.org/t/p";
export const ALTERNATES = 3;
const CONCURRENCY = 6;
// Fingerprint: 16x16 brightness gradients (240 bits). Unrelated posters
// differ in about 120 bits; repeats of one design mostly under 95.
export const MIN_DIFFERENCE = 96;
const HASH_W = 17;
const HASH_H = 16;

// /posters/<16 hex>.webp, matching the pattern the app accepts for local art.
export function localPosterPath(source) {
  return `/posters/${crypto.createHash("sha1").update(source).digest("hex").slice(0, 16)}.webp`;
}

export function tmdbFilePath(url) {
  const match = String(url || "").match(/^https:\/\/image\.tmdb\.org\/t\/p\/[a-z0-9]+(\/[A-Za-z0-9_-]+\.(?:jpg|jpeg|png))$/);
  return match ? match[1] : null;
}

// A full-image fingerprint plus a few crops, so the same artwork with a
// different border, credit block or framing still counts as a repeat.
const HASH_CROPS = [[0, 0, 1, 1], [0.08, 0.08, 0.84, 0.84], [0, 0, 1, 0.85], [0, 0.15, 1, 0.85], [0.1, 0, 0.8, 1]];

export async function posterHash(file) {
  const { width, height } = await sharp(file).metadata();
  const hashes = [];
  for (const [left, top, cropWidth, cropHeight] of HASH_CROPS) {
    const x = Math.floor(left * width);
    const y = Math.floor(top * height);
    const area = { left: x, top: y, width: Math.min(width - x, Math.floor(cropWidth * width)), height: Math.min(height - y, Math.floor(cropHeight * height)) };
    const pixels = await sharp(file).extract(area).greyscale().resize(HASH_W, HASH_H, { fit: "fill" }).raw().toBuffer();
    const bits = new Uint8Array((HASH_W - 1) * HASH_H);
    let index = 0;
    for (let row = 0; row < HASH_H; row += 1) {
      for (let column = 0; column < HASH_W - 1; column += 1) bits[index++] = pixels[row * HASH_W + column] > pixels[row * HASH_W + column + 1] ? 1 : 0;
    }
    hashes.push(bits);
  }
  return hashes;
}

export function hashDistance(a, b) {
  let difference = 0;
  for (let index = 0; index < a.length; index += 1) if (a[index] !== b[index]) difference += 1;
  return difference;
}

// Smallest difference between two posters: whole against whole, and each
// one's crops against the other whole. Plain bit arrays compare directly.
export function posterDistance(a, b) {
  if (!Array.isArray(a) || !Array.isArray(b)) return hashDistance(a, b);
  return Math.min(...a.map((hash) => hashDistance(hash, b[0])), ...b.map((hash) => hashDistance(a[0], hash)));
}

// Keeps candidates (in order) that differ enough from the default and from
// each other, up to `limit`. `getHash` returns null for an unusable image.
export async function pickDistinct(defaultHash, candidates, getHash, limit = ALTERNATES, minDifference = MIN_DIFFERENCE) {
  const kept = [];
  const seen = defaultHash ? [defaultHash] : [];
  for (const candidate of candidates) {
    if (kept.length >= limit) break;
    const hash = await getHash(candidate);
    if (!hash) continue;
    if (seen.some((other) => posterDistance(hash, other) < minDifference)) continue;
    kept.push(candidate);
    seen.push(hash);
  }
  return kept;
}

// Which TMDB files a film needs. `artworkUrl` is the library's current value.
export function planFilm(artworkUrl, tmdbPosters = []) {
  const keepLocal = typeof artworkUrl === "string" && artworkUrl.startsWith("/posters/");
  const libraryFile = tmdbFilePath(artworkUrl);
  const defaultFile = keepLocal ? null : libraryFile ?? tmdbPosters[0] ?? null;
  const alternates = tmdbPosters.filter((file) => file !== defaultFile && file !== libraryFile);
  return {
    defaultPath: keepLocal ? artworkUrl : defaultFile ? localPosterPath(defaultFile) : null,
    defaultFile,
    alternates: alternates.map((file) => ({ file, path: localPosterPath(file) })),
  };
}

async function download(file, size, width, quality) {
  const target = path.join(ROOT, "public", localPosterPath(file));
  if (fs.existsSync(target)) return true;
  for (let attempt = 1; attempt <= 3; attempt += 1) {
    try {
      const response = await fetch(`${IMAGE_BASE}/${size}${file}`);
      if (response.status === 404) return false;
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const input = Buffer.from(await response.arrayBuffer());
      const output = await sharp(input).resize({ width, withoutEnlargement: true }).webp({ quality }).toBuffer();
      fs.writeFileSync(`${target}.tmp`, output);
      fs.renameSync(`${target}.tmp`, target);
      return true;
    } catch (error) {
      if (attempt === 3) {
        console.error(`Could not fetch ${file}: ${error.message}`);
        return false;
      }
      await new Promise((resolve) => setTimeout(resolve, attempt * 1500));
    }
  }
  return false;
}

async function runPool(jobs, worker) {
  let next = 0;
  let done = 0;
  await Promise.all(Array.from({ length: CONCURRENCY }, async () => {
    while (next < jobs.length) {
      const job = jobs[next++];
      await worker(job);
      done += 1;
      if (done % 250 === 0) console.log(`${done} of ${jobs.length} images`);
    }
  }));
}

function writeFile(file, text) {
  fs.writeFileSync(`${file}.tmp`, text);
  fs.renameSync(`${file}.tmp`, file);
}

function parseArgs(argv) {
  const args = { limit: Infinity };
  for (let index = 0; index < argv.length; index += 1) if (argv[index] === "--limit") args.limit = Number(argv[++index]);
  return args;
}

export async function main(argv) {
  const args = parseArgs(argv);
  const { FILM_LIBRARY } = loadModule(path.join(ROOT, "app", "film-library.ts"));
  const { filmKey } = loadModule(path.join(ROOT, "lib", "film-keys.ts"));
  const credits = JSON.parse(fs.readFileSync(CREDITS_IN, "utf8"));
  fs.mkdirSync(POSTER_DIR, { recursive: true });
  fs.mkdirSync(DATA_DIR, { recursive: true });

  const plans = FILM_LIBRARY.slice(0, args.limit).map((film) => {
    const key = filmKey(film.title, film.year);
    return { film, key, ...planFilm(film.artworkUrl, credits.films[key]?.posters ?? []) };
  });

  const jobs = plans.filter((plan) => plan.defaultFile).map((plan) => ({ file: plan.defaultFile, size: "w500", width: 500, quality: 78 }));
  const ok = new Set();
  console.log(`${plans.length} films, ${jobs.length} default posters to check`);
  await runPool(jobs, async (job) => { if (await download(job.file, job.size, job.width, job.quality)) ok.add(job.file); });

  // Alternates: walk each film's candidates, downloading as needed, and keep
  // the first ALTERNATES that look different from what is already chosen.
  const hashOf = async (publicPath) => {
    try {
      return await posterHash(path.join(ROOT, "public", publicPath));
    } catch {
      return null;
    }
  };
  let skipped = 0;
  console.log("Choosing distinct alternates");
  await runPool(plans, async (plan) => {
    const defaultHash = plan.defaultPath ? await hashOf(plan.defaultPath) : null;
    let checked = 0;
    const chosen = await pickDistinct(defaultHash, plan.alternates, async (alternate) => {
      if (!(await download(alternate.file, "w342", 342, 74))) return null;
      checked += 1;
      return hashOf(alternate.path);
    });
    for (const alternate of chosen) ok.add(alternate.file);
    skipped += checked - chosen.length;
    plan.alternates = chosen;
  });

  // Point the library at the local files.
  const replacements = new Map();
  const addedCovers = {};
  for (const plan of plans) {
    if (!plan.defaultFile || !ok.has(plan.defaultFile)) continue;
    const current = plan.film.artworkUrl;
    if (current && !current.startsWith("/posters/")) replacements.set(current, plan.defaultPath);
    if (!current) addedCovers[`${plan.film.title}::${plan.film.year}`] = plan.defaultPath;
  }
  for (const source of LIBRARY_SOURCES) {
    let text = fs.readFileSync(source, "utf8");
    let changed = false;
    for (const [from, to] of replacements) {
      if (text.includes(from)) {
        text = text.split(from).join(to);
        changed = true;
      }
    }
    if (changed) writeFile(source, text);
  }
  if (Object.keys(addedCovers).length) {
    const covers = JSON.parse(fs.readFileSync(COVERS_PATH, "utf8"));
    writeFile(COVERS_PATH, `${JSON.stringify({ ...covers, ...addedCovers }, null, 2)}\n`);
  }

  // Slim credits file for the app, with local alternates.
  const films = {};
  for (const plan of plans) {
    const entry = credits.films[plan.key];
    const posters = plan.alternates.filter((alternate) => ok.has(alternate.file)).map((alternate) => alternate.path);
    if (!entry && !posters.length) continue;
    films[plan.key] = {
      cast: (entry?.cast ?? []).map(({ name, character }) => (character ? { name, character } : { name })),
      crew: (entry?.crew ?? []).map(({ name, job }) => ({ name, job })),
      posters,
    };
  }
  writeCreditShards(FILM_LIBRARY, { source: credits.source ?? null, films }, filmKey);

  // Remove bundled WebP files nothing points at any more (skipped repeats).
  let removed = 0;
  if (!Number.isFinite(args.limit)) {
    const referenced = new Set();
    for (const source of [...LIBRARY_SOURCES, SLIM_PATH]) for (const match of fs.readFileSync(source, "utf8").matchAll(/\/posters\/[a-f0-9]{16}\.(?:webp|jpg|png)/g)) referenced.add(match[0]);
    for (const name of fs.readdirSync(POSTER_DIR)) {
      if (/^[a-f0-9]{16}\.webp$/.test(name) && !referenced.has(`/posters/${name}`)) {
        fs.unlinkSync(path.join(POSTER_DIR, name));
        removed += 1;
      }
    }
  }
  const alternateCount = plans.reduce((total, plan) => total + plan.alternates.length, 0);
  console.log(`${alternateCount} distinct alternates chosen, ${skipped} look-alikes skipped, ${removed} unused files removed.`);

  const missing = plans.filter((plan) => !plan.defaultPath || (plan.defaultFile && !ok.has(plan.defaultFile))).length;
  console.log(`Done. ${ok.size} images bundled, ${replacements.size + Object.keys(addedCovers).length} library posters now local, ${missing} films without a poster.`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main(process.argv.slice(2)).catch((error) => {
    console.error(error);
    process.exitCode = 1;
  });
}
