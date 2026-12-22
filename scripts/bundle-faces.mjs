#!/usr/bin/env node
// Small square portraits of the library's directors, for the collector's
// report. Written to public/data/faces/<shard>.json as { key: base64 WebP },
// key and shard from directorKey() and shardOf(), so a page loads only the
// shards it needs and the site stays under Cloudflare's 20,000-file limit.
//
//   TMDB_API_KEY=... node scripts/bundle-faces.mjs [--limit 20]
//
// Each person is found through a film they directed, never by name alone.
// Progress is kept in --cache <file>, so a stopped run resumes.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import { loadModule } from "./import-tmdb.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const arg = (name) => { const at = process.argv.indexOf(name); return at > 0 ? process.argv[at + 1] : undefined; };
const KEY = process.env.TMDB_API_KEY;
if (!KEY) throw new Error("Set TMDB_API_KEY.");
const CACHE = arg("--cache") ?? path.join(ROOT, ".faces-cache.json");
const { FILM_LIBRARY } = loadModule(path.join(ROOT, "app", "film-library.ts"));
const { directorKey, peopleIn } = loadModule(path.join(ROOT, "lib", "directors.ts"));
const { shardOf } = loadModule(path.join(ROOT, "lib", "credit-shards.ts"));
const { filmKey } = loadModule(path.join(ROOT, "lib", "film-keys.ts"));
const overrides = JSON.parse(fs.readFileSync(path.join(ROOT, "scripts", "tmdb-overrides.json"), "utf8"));
const SIZE = 144;

const films = new Map(); // director key -> their films
for (const film of FILM_LIBRARY) for (const { key } of peopleIn(film.director)) films.set(key, [...(films.get(key) ?? []), film]);
const faces = fs.existsSync(CACHE) ? JSON.parse(fs.readFileSync(CACHE, "utf8")) : {}; // key -> base64, or "" when TMDB has none
const save = () => fs.writeFileSync(CACHE, JSON.stringify(faces));

async function get(url, options, tries = 4) {
  for (let attempt = 1; ; attempt += 1) {
    try {
      const response = await fetch(url, { ...options, signal: AbortSignal.timeout(20000) });
      if (response.ok) return response;
      if (response.status === 404) return null;
      if (attempt >= tries) throw new Error(`HTTP ${response.status}`);
      await new Promise((done) => setTimeout(done, (Number(response.headers.get("retry-after")) || attempt * 2) * 1000));
    } catch (error) {
      if (attempt >= tries) throw error;
      await new Promise((done) => setTimeout(done, attempt * 1000));
    }
  }
}
async function api(route, params = {}) {
  const url = new URL(`https://api.themoviedb.org/3${route}`);
  for (const [name, value] of Object.entries(params)) url.searchParams.set(name, value);
  const headers = {};
  if (KEY.startsWith("ey")) headers.authorization = `Bearer ${KEY}`; else url.searchParams.set("api_key", KEY);
  return (await get(url, { headers }))?.json();
}

const crews = new Map();
function directorsOf(film) {
  const id = filmKey(film.title, film.year);
  if (!crews.has(id)) crews.set(id, (async () => {
    let ids = Number.isInteger(overrides[id]) ? [overrides[id]] : [];
    if (!ids.length) {
      const found = await api("/search/movie", { query: film.title, ...(film.year ? { year: film.year } : {}) });
      ids = (found?.results ?? []).slice(0, 2).map((result) => result.id);
    }
    const people = [];
    for (const movie of ids) people.push(...((await api(`/movie/${movie}/credits`))?.crew ?? []).filter((member) => member.job === "Director"));
    return people;
  })());
  return crews.get(id);
}

async function faceOf(key) {
  for (const film of films.get(key).slice(0, 3)) {
    const person = (await directorsOf(film)).find((member) => directorKey(member.name) === key);
    if (!person) continue;
    if (!person.profile_path) return "";
    const response = await get(`https://image.tmdb.org/t/p/w185${person.profile_path}`);
    if (!response) return "";
    const image = sharp(Buffer.from(await response.arrayBuffer()));
    const { width, height } = await image.metadata();
    const side = Math.min(width, height);
    // Portraits are 2:3 with the face in the upper part.
    const top = Math.round(Math.max(0, height - side) * 0.22);
    return (await image.extract({ left: Math.round((width - side) / 2), top, width: side, height: side }).resize(SIZE, SIZE).webp({ quality: 68 }).toBuffer()).toString("base64");
  }
  return "";
}

const queue = [...films.keys()].filter((key) => !(key in faces)).slice(0, Number(arg("--limit")) || undefined);
const total = queue.length;
let done = 0, failed = 0;
await Promise.all(Array.from({ length: 14 }, async () => {
  for (let key = queue.shift(); key; key = queue.shift()) {
    try { faces[key] = await faceOf(key); } catch { failed += 1; }
    if (++done % 200 === 0) { save(); console.log(`${done}/${total}`); }
  }
}));
save();
const shards = {};
for (const key of Object.keys(faces).sort()) if (faces[key] && films.has(key)) (shards[shardOf(key)] ??= {})[key] = faces[key];
const out = path.join(ROOT, "public", "data", "faces");
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });
for (const [shard, entries] of Object.entries(shards)) fs.writeFileSync(path.join(out, `${shard}.json`), JSON.stringify(entries));
console.log(`${Object.values(faces).filter(Boolean).length} faces of ${films.size} directors, ${failed} failed (run again to retry)`);
