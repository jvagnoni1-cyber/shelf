import { FILM_LIBRARY, type FilmReference } from "../app/film-library";
import { filmKey, slugify } from "./film-keys";
import { roleForJob, shardOf, type PersonShardEntry } from "./credit-shards";

export { roleForJob };

// Directors are indexed straight away because they are part of every film
// record. Cast, crew and alternate posters live in small shard files
// (public/data/films/<shard>.json and public/data/people/<shard>.json, see
// lib/credit-shards.ts) that load when a film or person page opens, so the
// app never downloads credits for the whole library at once.

export type CreditPerson = { name: string; tmdbId?: number; character?: string; job?: string; department?: string; order?: number };
export type FilmCredits = { tmdbId?: number; cast: CreditPerson[]; crew: CreditPerson[]; posters?: string[] };
type CreditsFile = { source?: string | null; generatedAt?: string | null; films: Record<string, FilmCredits> };

export type LibraryFilm = FilmReference & { key: string };
// One entry per film per person, with every role they had on it (in
// ROLE_ORDER order, so roles[0] is the main one).
export type PersonFilm = { key: string; title: string; year?: number; artworkUrl?: string; roles: string[]; jobs: string[]; character?: string };
export type Person = { slug: string; name: string; tmdbId?: number; films: PersonFilm[] };

export const ROLE_ORDER = ["Director", "Writer", "Producer", "Cinematography", "Music", "Cast"];

const filmCredits = new Map<string, FilmCredits>();
let source: string | null = null;

export function creditsSource() {
  return source;
}

// "Joel and Ethan Coen" -> ["Joel Coen", "Ethan Coen"]: a single first name
// borrows the surname of the name after it.
export function splitDirectors(value: string): string[] {
  const parts = value.split(/\s+and\s+|\s+&\s+/i).map((name) => name.trim()).filter(Boolean);
  if (parts.length < 2) return parts;
  const surname = parts[parts.length - 1].split(" ").slice(1).join(" ");
  return parts.map((name, index) => {
    if (index < parts.length - 1 && !name.includes(" ") && surname) return `${name} ${surname}`;
    return name;
  });
}

export const LIBRARY: LibraryFilm[] = FILM_LIBRARY.map((film) => ({ ...film, key: filmKey(film.title, film.year) }));
const filmsByKey = new Map(LIBRARY.map((film) => [film.key, film]));
let people = new Map<string, Person>();

function personFor(name: string, tmdbId?: number) {
  const slug = slugify(name);
  let person = people.get(slug);
  if (!person) {
    person = { slug, name, tmdbId, films: [] };
    people.set(slug, person);
  }
  if (!person.tmdbId && tmdbId) person.tmdbId = tmdbId;
  return person;
}

type FilmBase = { key: string; title: string; year?: number; artworkUrl?: string };

function addFilm(person: Person, base: FilmBase, role: string, job?: string, character?: string) {
  let entry = person.films.find((existing) => existing.key === base.key);
  if (!entry) {
    entry = { ...base, roles: [], jobs: [] };
    person.films.push(entry);
  }
  if (!entry.roles.includes(role)) {
    entry.roles.push(role);
    entry.roles.sort((a, b) => ROLE_ORDER.indexOf(a) - ROLE_ORDER.indexOf(b));
  }
  if (job && !entry.jobs.includes(job)) entry.jobs.push(job);
  if (character && !entry.character) entry.character = character;
}

function baseFor(film: LibraryFilm): FilmBase {
  return { key: film.key, title: film.title, year: film.year, artworkUrl: film.artworkUrl };
}

function sortFilms(person: Person) {
  person.films.sort((a, b) => (b.year ?? 0) - (a.year ?? 0) || a.title.localeCompare(b.title));
}

function addFilmCredits(film: LibraryFilm, credits: FilmCredits) {
  const base = baseFor(film);
  for (const member of credits.cast ?? []) addFilm(personFor(member.name, member.tmdbId), base, "Cast", undefined, member.character);
  for (const member of credits.crew ?? []) {
    const role = roleForJob(member.job ?? "");
    if (role) addFilm(personFor(member.name, member.tmdbId), base, role, member.job);
  }
}

function buildIndex() {
  people = new Map<string, Person>();
  for (const film of LIBRARY) {
    for (const name of splitDirectors(film.director)) addFilm(personFor(name), baseFor(film), "Director");
  }
  for (const person of people.values()) sortFilms(person);
}
buildIndex();

// Add a whole credits file at once and index everyone in it. Used by tests
// and by anything that already holds credits for many films.
export function applyCredits(data: CreditsFile) {
  source = data.source ?? source;
  for (const [key, credits] of Object.entries(data.films ?? {})) {
    filmCredits.set(key, credits);
    const film = filmsByKey.get(key);
    if (film) addFilmCredits(film, credits);
  }
  for (const person of people.values()) sortFilms(person);
}

// Shard loading. Each shard is fetched once; a failed fetch (offline) is
// forgotten so the next visit tries again, and pages keep working with
// directors only in the meantime.
const shardRequests = new Map<string, Promise<void>>();
const loadedFilmShards = new Set<string>();
const loadedPeople = new Set<string>();

function loadShard(path: string, apply: (data: unknown) => void) {
  let request = shardRequests.get(path);
  if (!request) {
    request = fetch(path)
      .then((response) => (response.ok ? response.json() : Promise.reject(new Error(`${path} ${response.status}`))))
      .then(apply)
      .catch(() => {
        shardRequests.delete(path);
      });
    shardRequests.set(path, request);
  }
  return request;
}

export function hasFilmCredits(key: string) {
  return filmCredits.has(key) || loadedFilmShards.has(shardOf(key));
}

export function loadFilmCredits(key: string): Promise<void> {
  const shard = shardOf(key);
  if (filmCredits.has(key) || loadedFilmShards.has(shard)) return Promise.resolve();
  return loadShard(`/data/films/${shard}.json`, (data) => {
    const file = data as { source?: string; films?: Record<string, FilmCredits> };
    source = file.source ?? source;
    for (const [filmId, credits] of Object.entries(file.films ?? {})) if (!filmCredits.has(filmId)) filmCredits.set(filmId, credits);
    loadedFilmShards.add(shard);
  });
}

export function hasPersonCredits(slug: string) {
  return loadedPeople.has(slug);
}

export function loadPersonCredits(slug: string): Promise<void> {
  if (loadedPeople.has(slug)) return Promise.resolve();
  const shard = shardOf(slug);
  return loadShard(`/data/people/${shard}.json`, (data) => {
    const file = data as { source?: string; people?: Record<string, PersonShardEntry> };
    source = file.source ?? source;
    for (const [personSlug, entry] of Object.entries(file.people ?? {})) {
      if (loadedPeople.has(personSlug)) continue;
      loadedPeople.add(personSlug);
      const person = personFor(entry.name);
      for (const [filmId, roles, jobs, character] of entry.films) {
        const film = filmsByKey.get(filmId);
        if (!film) continue;
        for (const role of roles) {
          const roleJobs = jobs.filter((job) => roleForJob(job) === role);
          if (roleJobs.length) for (const job of roleJobs) addFilm(person, baseFor(film), role, job, role === "Cast" ? character : undefined);
          else addFilm(person, baseFor(film), role, undefined, role === "Cast" ? character : undefined);
        }
      }
      sortFilms(person);
    }
    // Names in this shard that were not in it still count as loaded.
    loadedPeople.add(slug);
  });
}

// 1-based position in the reference library. Expansions are appended, so a
// film keeps its number when new batches arrive.
const catalogueNumbers = new Map(LIBRARY.map((film, index) => [film.key, index + 1]));
export function catalogueNumber(key: string): number | undefined {
  return catalogueNumbers.get(key);
}

// Bundled alternate posters (local /posters/ paths), best-voted first.
export function posterVariants(key: string): string[] {
  return (filmCredits.get(key)?.posters ?? []).filter((file) => file.startsWith("/posters/"));
}

export function getFilm(key: string) {
  return filmsByKey.get(key);
}

export function getPerson(slug: string) {
  return people.get(slug);
}

export function getCredits(key: string): FilmCredits | undefined {
  return filmCredits.get(key);
}

// fallback describes a film that is not in the library (an edition typed in
// by hand), so its page can still open.
export function filmPeople(key: string, fallback?: FilmReference) {
  const film: LibraryFilm | undefined = filmsByKey.get(key) ?? (fallback ? { ...fallback, key } : undefined);
  if (!film) return null;
  const credits = filmCredits.get(key);
  const directors = splitDirectors(film.director).map((name) => ({ name, slug: slugify(name) }));
  const cast = (credits?.cast ?? []).map((member) => ({ name: member.name, character: member.character ?? "", slug: slugify(member.name) }));
  // One line per person per role: "Producer, Executive Producer" together.
  const crew: { name: string; job: string; slug: string; role: string }[] = [];
  for (const member of credits?.crew ?? []) {
    const role = roleForJob(member.job ?? "");
    if (!role || role === "Director") continue;
    const job = member.job ?? role;
    const existing = crew.find((entry) => entry.name === member.name && entry.role === role);
    if (existing) {
      if (!existing.job.split(", ").includes(job)) existing.job = `${existing.job}, ${job}`;
      continue;
    }
    crew.push({ name: member.name, job, slug: slugify(member.name), role });
  }
  return { film, directors, cast, crew };
}

// Films that share a director (strongest), a genre, or a close release year.
export function similarFilms(key: string, limit = 12): LibraryFilm[] {
  const film = filmsByKey.get(key);
  if (!film) return [];
  const directorSlugs = new Set(splitDirectors(film.director).map(slugify));
  return LIBRARY
    .filter((other) => other.key !== key)
    .map((other) => {
      const sharesDirector = splitDirectors(other.director).some((name) => directorSlugs.has(slugify(name)));
      const gap = Math.abs(other.year - film.year);
      const score = (sharesDirector ? 3 : 0) + (other.genre === film.genre ? 1 : 0) + (gap <= 5 ? 1 : 0);
      return { film: other, score, gap };
    })
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score || a.gap - b.gap || a.film.title.localeCompare(b.film.title))
    .slice(0, limit)
    .map((entry) => entry.film);
}

// Library search for people: a list of everyone with at least 3 films,
// fetched the first time someone searches.
type PersonHit = { slug: string; name: string; films: number };
let peopleIndex: { slug: string; name: string; films: number; search: string }[] | null = null;
let peopleIndexRequest: Promise<void> | null = null;

export function loadPeopleIndex(): Promise<void> {
  if (peopleIndex) return Promise.resolve();
  if (!peopleIndexRequest) {
    peopleIndexRequest = fetch("/data/people-index.json")
      .then((response) => (response.ok ? response.json() : Promise.reject(new Error(`people-index ${response.status}`))))
      .then((rows: [string, number][]) => {
        peopleIndex = rows.map(([name, films]) => ({ slug: slugify(name), name, films, search: ` ${slugify(name).replace(/-/g, " ")}` }));
      })
      .catch(() => {
        peopleIndexRequest = null;
      });
  }
  return peopleIndexRequest;
}

export function hasPeopleIndex() {
  return peopleIndex !== null;
}

// People whose name has a word starting with the search ("statham" finds
// Jason Statham), most films first.
export function searchPeople(query: string, limit = 8): PersonHit[] {
  const needle = slugify(query).replace(/-/g, " ");
  if (!peopleIndex || needle.length < 3) return [];
  const hits: PersonHit[] = [];
  for (const person of peopleIndex) {
    if (person.search.includes(` ${needle}`)) hits.push({ slug: person.slug, name: person.name, films: person.films });
    if (hits.length >= limit) break;
  }
  return hits;
}
