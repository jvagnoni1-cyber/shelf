// Writes the credit shards the app reads (see lib/credit-shards.ts) from the
// slim credits file data/credits.json (cast, crew and local alternate posters
// for every film; kept in the repository, not served).

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { loadModule } from "./import-tmdb.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
export const SLIM_PATH = path.join(ROOT, "data", "credits.json");
const LEGACY_PATH = path.join(ROOT, "public", "data", "credits.json");
const FILMS_DIR = path.join(ROOT, "public", "data", "films");
const PEOPLE_DIR = path.join(ROOT, "public", "data", "people");

const { shardOf, roleForJob } = loadModule(path.join(ROOT, "lib", "credit-shards.ts"));
const { slugify } = loadModule(path.join(ROOT, "lib", "film-keys.ts"));

export function readSlimCredits() {
  for (const file of [SLIM_PATH, LEGACY_PATH]) if (fs.existsSync(file)) return JSON.parse(fs.readFileSync(file, "utf8"));
  return { source: "TMDB", generatedAt: null, films: {} };
}

function writeJson(file, value) {
  fs.writeFileSync(`${file}.tmp`, JSON.stringify(value));
  fs.renameSync(`${file}.tmp`, file);
}

const PEOPLE_INDEX_MIN = 3;
const ROLE_ORDER = ["Director", "Writer", "Producer", "Cinematography", "Music", "Cast"];

// Builds the people index for the films in the library.
export function buildPeople(library, films, filmKey) {
  const people = new Map();
  const entryFor = (name, key) => {
    const slug = slugify(name);
    let person = people.get(slug);
    if (!person) people.set(slug, (person = { name, films: new Map() }));
    let film = person.films.get(key);
    if (!film) person.films.set(key, (film = { roles: [], jobs: [], character: "" }));
    return film;
  };
  for (const libraryFilm of library) {
    const key = filmKey(libraryFilm.title, libraryFilm.year);
    const credits = films[key];
    if (!credits) continue;
    for (const member of credits.cast ?? []) {
      const film = entryFor(member.name, key);
      if (!film.roles.includes("Cast")) film.roles.push("Cast");
      if (member.character && !film.character) film.character = member.character;
    }
    for (const member of credits.crew ?? []) {
      const role = roleForJob(member.job ?? "");
      if (!role) continue;
      const film = entryFor(member.name, key);
      if (!film.roles.includes(role)) film.roles.push(role);
      if (member.job && !film.jobs.includes(member.job)) film.jobs.push(member.job);
    }
  }
  return people;
}

export function writeCreditShards(library, slim, filmKey) {
  fs.mkdirSync(path.dirname(SLIM_PATH), { recursive: true });
  writeJson(SLIM_PATH, { source: slim.source ?? "TMDB", generatedAt: new Date().toISOString(), films: slim.films });

  const libraryKeys = new Set(library.map((film) => filmKey(film.title, film.year)));
  const filmShards = new Map();
  for (const [key, credits] of Object.entries(slim.films)) {
    if (!libraryKeys.has(key)) continue;
    const shard = shardOf(key);
    if (!filmShards.has(shard)) filmShards.set(shard, {});
    filmShards.get(shard)[key] = credits;
  }
  const peopleShards = new Map();
  const people = buildPeople(library, slim.films, filmKey);
  for (const [slug, person] of people) {
    const shard = shardOf(slug);
    if (!peopleShards.has(shard)) peopleShards.set(shard, {});
    peopleShards.get(shard)[slug] = {
      name: person.name,
      films: [...person.films].map(([key, film]) => {
        const roles = film.roles.sort((a, b) => ROLE_ORDER.indexOf(a) - ROLE_ORDER.indexOf(b));
        return film.character ? [key, roles, film.jobs, film.character] : [key, roles, film.jobs];
      }),
    };
  }
  for (const dir of [FILMS_DIR, PEOPLE_DIR]) {
    fs.rmSync(dir, { recursive: true, force: true });
    fs.mkdirSync(dir, { recursive: true });
  }
  const meta = { source: slim.source ?? "TMDB" };
  for (let index = 0; index < 256; index += 1) {
    const shard = index.toString(16).padStart(2, "0");
    writeJson(path.join(FILMS_DIR, `${shard}.json`), { ...meta, films: filmShards.get(shard) ?? {} });
    writeJson(path.join(PEOPLE_DIR, `${shard}.json`), { ...meta, people: peopleShards.get(shard) ?? {} });
  }
  // Names for the Library search: everyone with at least 3 films, most films
  // first. [name, film count]; the app derives the slug from the name.
  const index = [...people.values()].filter((person) => person.films.size >= PEOPLE_INDEX_MIN).sort((a, b) => b.films.size - a.films.size).map((person) => [person.name, person.films.size]);
  writeJson(path.join(ROOT, "public", "data", "people-index.json"), index);
  fs.rmSync(LEGACY_PATH, { force: true });
  return { films: [...filmShards.values()].reduce((sum, shard) => sum + Object.keys(shard).length, 0), people: people.size };
}
