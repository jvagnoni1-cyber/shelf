// Curated shelves (12.45): collections of films a person puts together, each
// with a title, a description, an order and its own cabinet. Saved on the
// device; synced to the account; shared only when the owner says so.
import { bookendSettingsFrom, type BookendSettings } from "./bookend-settings";
import type { ShelfBook } from "../components/display-shelf";
import { isSpineDesign, type SpineDesign } from "./spine-designs";
import { hashOf } from "./cloud-sync";
import { canonicalFilmKey } from "./film-keys";

export const SHELF_FILMS = 30;
export const SHELVES_MAX = 50;
export const TITLE_MAX = 60;
export const DESCRIPTION_MAX = 400;
export const SHELF_LOOKS = [["den", "The Den"], ["gallery", "Gallery"], ["noir", "Noir"], ["neon", "Neon Room"]] as const;
export type ShelfLook = (typeof SHELF_LOOKS)[number][0];
export type Visibility = "private" | "link" | "public";

/** A film on a shelf, with enough about its case for other people to see it
 * properly. Never what it cost, its notes, or the owner's own photos. */
export type ShelfFilm = { key: string; title: string; year?: number; director?: string; format?: string; label?: string; edition?: string; packaging?: string; discs?: number; cover?: string };

export type CuratedShelf = {
  id: string;
  title: string;
  description: string;
  films: ShelfFilm[];
  theme: ShelfLook;
  design: SpineDesign;
  bookends: BookendSettings;
  visibility: Visibility;
  madeAt: number;
  // Kept as a marker so the account and other devices remove it too.
  deleted?: boolean;
};
export type ShelfRow = { id: string; title: string; description: string; films: ShelfFilm[]; theme: string; design: string; bookends: Record<string, unknown>; visibility: string; made_at: number; deleted: boolean };
export type RemoteShelfRow = ShelfRow & { updated_at: string };
export type ShelfBase = Record<string, { hash: string; at: string }>;

const BUNDLED = /^\/posters\/[a-f0-9]{16}\.(jpg|png|webp)$/;
const ID = /^[A-Za-z0-9]{12,24}$/;
const text = (value: unknown, max: number) => (typeof value === "string" ? value.slice(0, max) : "");

export const isShelfId = (value: string) => ID.test(value);
/** 16 letters and digits: enough that a link can't be guessed. */
export function newShelfId() {
  const letters = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789";
  let id = "";
  while (id.length < 16) for (const byte of crypto.getRandomValues(new Uint8Array(24))) if (byte < letters.length * 4 && id.length < 16) id += letters[byte % letters.length];
  return id;
}

export function cleanFilm(value: unknown): ShelfFilm | null {
  if (!value || typeof value !== "object") return null;
  const raw = value as Record<string, unknown>;
  const key = canonicalFilmKey(text(raw.key, 320)), title = text(raw.title, 300).trim();
  if (!key || !title) return null;
  const film: ShelfFilm = { key, title };
  if (typeof raw.year === "number" && raw.year > 1800 && raw.year < 2200) film.year = Math.round(raw.year);
  for (const [field, max] of [["director", 200], ["format", 40], ["label", 80], ["edition", 120], ["packaging", 60]] as const) { const clean = text(raw[field], max).trim(); if (clean) film[field] = clean; }
  if (typeof raw.discs === "number" && raw.discs > 0 && raw.discs < 500) film.discs = Math.round(raw.discs);
  if (typeof raw.cover === "string" && BUNDLED.test(raw.cover)) film.cover = raw.cover;
  return film;
}

/** A shelf from anywhere (this device, a backup, the account, someone else's
 * link), made safe to draw; null when it isn't one. */
export function cleanShelf(value: unknown): CuratedShelf | null {
  if (!value || typeof value !== "object") return null;
  const raw = value as Record<string, unknown>;
  if (typeof raw.id !== "string" || !ID.test(raw.id)) return null;
  const seen = new Set<string>();
  const films = (Array.isArray(raw.films) ? raw.films : []).map(cleanFilm).filter((film): film is ShelfFilm => Boolean(film) && !seen.has((film as ShelfFilm).key) && Boolean(seen.add((film as ShelfFilm).key)));
  const shelf: CuratedShelf = {
    id: raw.id,
    title: text(raw.title, TITLE_MAX),
    description: text(raw.description, DESCRIPTION_MAX),
    films: films.slice(0, SHELF_FILMS),
    theme: SHELF_LOOKS.some(([id]) => id === raw.theme) ? raw.theme as ShelfLook : "den",
    design: isSpineDesign(raw.design) ? raw.design : "cinematic",
    bookends: bookendSettingsFrom(raw.bookends),
    visibility: raw.visibility === "link" || raw.visibility === "public" ? raw.visibility : "private",
    madeAt: Number(raw.madeAt ?? raw.made_at) || 0,
  };
  if (raw.deleted === true) shelf.deleted = true;
  return shelf;
}

export function filmFromBook(book: ShelfBook): ShelfFilm {
  return cleanFilm({ ...book, cover: book.coverSrc }) as ShelfFilm;
}
export function bookFromFilm(film: ShelfFilm, artwork = ""): ShelfBook {
  return { key: film.key, title: film.title, year: film.year, director: film.director, coverSrc: film.cover || artwork, format: film.format, label: film.label, edition: film.edition, packaging: film.packaging, discs: film.discs };
}

/** Started but never given a name, a word or a film. Not listed or synced. */
export const isBlank = (shelf: CuratedShelf) => !shelf.title.trim() && !shelf.description.trim() && !shelf.films.length;

export function toShelfRow(shelf: CuratedShelf): ShelfRow {
  // A removed shelf leaves nothing behind but its id.
  if (shelf.deleted) return { id: shelf.id, title: "", description: "", films: [], theme: "den", design: "cinematic", bookends: {}, visibility: "private", made_at: shelf.madeAt, deleted: true };
  return { id: shelf.id, title: shelf.title, description: shelf.description, films: shelf.films, theme: shelf.theme, design: shelf.design, bookends: { ...shelf.bookends }, visibility: shelf.visibility, made_at: shelf.madeAt, deleted: false };
}

/** What the person chose. Case details come from the collection, so they
 * don't count as a change (see stateHash in cloud-sync.ts). */
export function shelfHash(shelf: CuratedShelf) {
  if (shelf.deleted) return "deleted";
  return hashOf([shelf.title, shelf.description, shelf.films.map((film) => film.key), shelf.theme, shelf.design, { ...shelf.bookends }, shelf.visibility]);
}

/** One sync: which shelves to keep here, which to send, and what both sides
 * now agree on. A shelf changed here wins over one changed elsewhere. */
export function mergeShelves(local: CuratedShelf[], remote: RemoteShelfRow[], base: ShelfBase): { shelves: CuratedShelf[]; sends: CuratedShelf[]; base: ShelfBase; pulled: boolean } {
  const theirs = new Map(remote.map((row) => [row.id, row]));
  const next: ShelfBase = {};
  const shelves: CuratedShelf[] = [], sends: CuratedShelf[] = [];
  let pulled = false;
  for (const mine of local) {
    const row = theirs.get(mine.id);
    theirs.delete(mine.id);
    const other = row && cleanShelf(row);
    if (!row || !other) {
      // Never sent. A shelf removed before it was ever sent just goes.
      if (mine.deleted) { pulled = true; continue; }
      shelves.push(mine);
      if (!isBlank(mine)) sends.push(mine);
      continue;
    }
    const known = base[mine.id];
    const same = shelfHash(mine) === shelfHash(other);
    if (same) {
      if (mine.deleted) { pulled = true; continue; }
      next[mine.id] = { hash: shelfHash(other), at: row.updated_at };
      shelves.push(mine);
      if (hashOf(mine.films) !== hashOf(other.films)) sends.push(mine);
    } else if (known && shelfHash(mine) !== known.hash) {
      next[mine.id] = known;
      shelves.push(mine);
      sends.push(mine);
    } else {
      pulled = true;
      if (other.deleted) continue;
      next[mine.id] = { hash: shelfHash(other), at: row.updated_at };
      shelves.push(other);
    }
  }
  for (const row of theirs.values()) {
    const other = cleanShelf(row);
    if (!other || other.deleted) continue;
    next[row.id] = { hash: shelfHash(other), at: row.updated_at };
    shelves.push(other);
    pulled = true;
  }
  return { shelves, sends, base: next, pulled };
}

/** Shelves from a backup: missing ones are added, private until the owner
 * shares them again; existing ones are kept as they are. */
export function restoreShelves(current: CuratedShelf[], saved: unknown): { shelves: CuratedShelf[]; added: number } {
  const have = new Set(current.filter((shelf) => !shelf.deleted).map((shelf) => shelf.id));
  const fresh = (Array.isArray(saved) ? saved : []).map(cleanShelf).filter((shelf): shelf is CuratedShelf => Boolean(shelf) && !(shelf as CuratedShelf).deleted && !have.has((shelf as CuratedShelf).id) && !isBlank(shelf as CuratedShelf))
    .slice(0, Math.max(0, SHELVES_MAX - have.size)).map((shelf) => ({ ...shelf, visibility: "private" as const }));
  const back = new Set(fresh.map((shelf) => shelf.id));
  return { shelves: [...current.filter((shelf) => !back.has(shelf.id)), ...fresh], added: fresh.length };
}
