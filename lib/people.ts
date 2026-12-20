import { FILM_LIBRARY, type FilmReference } from "../app/film-library";
import { filmKey, slugify } from "./film-keys";

// Directors are indexed straight away because they are part of every film
// record. Cast, crew and alternate posters live in public/data/credits.json
// (written by scripts/bundle-posters.mjs) and are loaded with loadCredits()
// the first time a film or person page opens, so they stay out of the main
// app bundle.

export type CreditPerson = { name: string; tmdbId?: number; character?: string; job?: string; department?: string; order?: number };
export type FilmCredits = { tmdbId?: number; cast: CreditPerson[]; crew: CreditPerson[]; posters?: string[] };
type CreditsFile = { source?: string | null; generatedAt?: string | null; films: Record<string, FilmCredits> };

export type LibraryFilm = FilmReference & { key: string };
// One entry per film per person, with every role they had on it (in
// ROLE_ORDER order, so roles[0] is the main one).
export type PersonFilm = { key: string; title: string; year?: number; artworkUrl?: string; roles: string[]; jobs: string[]; character?: string };
export type Person = { slug: string; name: string; tmdbId?: number; films: PersonFilm[] };

export const ROLE_ORDER = ["Director", "Writer", "Producer", "Cinematography", "Music", "Cast"];

let creditsFile: CreditsFile = { source: null, generatedAt: null, films: {} };
let creditsLoaded = false;

export function creditsSource() {
  return creditsFile.source ?? null;
}

export function hasCreditsLoaded() {
  return creditsLoaded;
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

export function roleForJob(job: string): string | null {
  if (job === "Director") return "Director";
  if (job === "Producer" || job === "Executive Producer") return "Producer";
  if (job === "Screenplay" || job === "Writer" || job === "Story") return "Writer";
  if (job === "Director of Photography") return "Cinematography";
  if (job === "Original Music Composer") return "Music";
  return null;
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

function buildIndex() {
  people = new Map<string, Person>();
  for (const film of LIBRARY) {
    const base = { key: film.key, title: film.title, year: film.year, artworkUrl: film.artworkUrl };
    for (const name of splitDirectors(film.director)) {
      addFilm(personFor(name), base, "Director");
    }
    const filmCredits = creditsFile.films[film.key];
    if (!filmCredits) continue;
    for (const member of filmCredits.cast ?? []) {
      addFilm(personFor(member.name, member.tmdbId), base, "Cast", undefined, member.character);
    }
    for (const member of filmCredits.crew ?? []) {
      const role = roleForJob(member.job ?? "");
      if (!role) continue;
      addFilm(personFor(member.name, member.tmdbId), base, role, member.job);
    }
  }
  for (const person of people.values()) {
    person.films.sort((a, b) => (b.year ?? 0) - (a.year ?? 0) || a.title.localeCompare(b.title));
  }
}
buildIndex();

// Replace the credits data and rebuild the people index. Exported for tests.
export function applyCredits(data: CreditsFile) {
  creditsFile = { source: data.source ?? null, generatedAt: data.generatedAt ?? null, films: data.films ?? {} };
  creditsLoaded = true;
  buildIndex();
}

let creditsRequest: Promise<void> | null = null;
// Fetch public/data/credits.json once. If it is missing or offline, pages keep
// working with directors only and the next call tries again.
export function loadCredits(): Promise<void> {
  if (creditsLoaded) return Promise.resolve();
  if (!creditsRequest) {
    creditsRequest = fetch("/data/credits.json")
      .then((response) => (response.ok ? response.json() : Promise.reject(new Error(`credits ${response.status}`))))
      .then((data: CreditsFile) => applyCredits(data))
      .catch(() => {
        creditsRequest = null;
      });
  }
  return creditsRequest;
}

// 1-based position in the reference library. Expansions are appended, so a
// film keeps its number when new batches arrive.
const catalogueNumbers = new Map(LIBRARY.map((film, index) => [film.key, index + 1]));
export function catalogueNumber(key: string): number | undefined {
  return catalogueNumbers.get(key);
}

// Bundled alternate posters (local /posters/ paths), best-voted first.
export function posterVariants(key: string): string[] {
  return (creditsFile.films[key]?.posters ?? []).filter((file) => file.startsWith("/posters/"));
}

export function getFilm(key: string) {
  return filmsByKey.get(key);
}

export function getPerson(slug: string) {
  return people.get(slug);
}

export function getCredits(key: string): FilmCredits | undefined {
  return creditsFile.films[key];
}

export function filmPeople(key: string) {
  const film = filmsByKey.get(key);
  if (!film) return null;
  const filmCredits = creditsFile.films[key];
  const directors = splitDirectors(film.director).map((name) => ({ name, slug: slugify(name) }));
  const cast = (filmCredits?.cast ?? []).map((member) => ({ name: member.name, character: member.character ?? "", slug: slugify(member.name) }));
  // One line per person per role: "Producer, Executive Producer" together.
  const crew: { name: string; job: string; slug: string; role: string }[] = [];
  for (const member of filmCredits?.crew ?? []) {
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
