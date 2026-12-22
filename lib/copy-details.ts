// What makes a copy yours (12.47): its story, where it is kept, who has
// borrowed it and photos of it. Always private: only its owner sees it.
import { filmKey } from "./film-keys";
import type { DiscItem } from "./shelf-types";

export type Loan = { to: string; on: string; due?: string };
/** A film inside a box set. `watched` as for the copy itself. */
export type BoxFilm = { title: string; year?: number; watched?: string };
export type CopyDetails = {
  found?: string; // where it was found
  from?: string; // who it came from
  why?: string; // why it is kept
  place?: string; // where it is stored
  lent?: Loan;
  // The day it was last watched, or "yes" when the day isn't known (12.48).
  watched?: string;
  // What is in the box, for a box set. The box then stands for these films.
  films?: BoxFilm[];
  // References into the image store ("idb:…"), or the images themselves
  // where that store is missing. They stay on this device and in backups.
  photos?: string[];
};
// Two columns in the account: the story, and (12.48) what was watched and is
// in the box. Shelf 12.47 would drop fields it doesn't know from the first.
export type SyncedCopy = Omit<CopyDetails, "photos" | "watched" | "films">;
export type Viewing = Pick<CopyDetails, "watched" | "films">;

export const PHOTOS_MAX = 6;
export const BOX_MAX = 40;
export const COPY_LIMITS = { found: 300, from: 80, why: 1000, place: 60, to: 80 } as const;
const PHOTO = /^(idb:[a-f0-9]{16}|data:image\/(webp|jpeg|png);base64,[A-Za-z0-9+/=]+)$/;
const DATE = /^\d{4}-\d{2}-\d{2}$/;

const watchedMark = (value: unknown) => (typeof value === "string" && (value === "yes" || DATE.test(value)) ? value : undefined);
/** Has more to show than a watched mark. */
export const hasStory = (copy: CopyDetails | undefined) => Boolean(copy && (copy.found || copy.from || copy.why || copy.place || copy.lent || copy.films || copy.photos));

/** Cut to length without leaving half an emoji, which the database refuses. */
export function clipText(value: unknown, max: number): string {
  return typeof value === "string" ? value.replace(/\0/g, "").slice(0, max).replace(/[\uD800-\uDBFF]$/, "") : "";
}

/** Copy details from anywhere (saved, a backup, the account), or undefined
 * when there is nothing in them. */
export function cleanCopy(value: unknown): CopyDetails | undefined {
  if (!value || typeof value !== "object") return undefined;
  const raw = value as Record<string, unknown>;
  const copy: CopyDetails = {};
  for (const field of ["found", "from", "why", "place"] as const) {
    const text = clipText(raw[field], COPY_LIMITS[field]).trim();
    if (text) copy[field] = text;
  }
  if (raw.lent && typeof raw.lent === "object") {
    const loan = raw.lent as Record<string, unknown>, to = clipText(loan.to, COPY_LIMITS.to).trim();
    if (to) {
      copy.lent = { to, on: typeof loan.on === "string" && DATE.test(loan.on) ? loan.on : "" };
      if (typeof loan.due === "string" && DATE.test(loan.due)) copy.lent.due = loan.due;
    }
  }
  const watched = watchedMark(raw.watched);
  if (watched) copy.watched = watched;
  const films = new Map<string, BoxFilm>();
  for (const entry of Array.isArray(raw.films) ? raw.films : []) {
    const title = clipText(entry?.title, 120).trim(), year = Number(entry?.year);
    if (!title) continue;
    const film: BoxFilm = { title };
    if (Number.isInteger(year) && year > 1800 && year < 2200) film.year = year;
    const seen = watchedMark(entry.watched);
    if (seen) film.watched = seen;
    const key = filmKey(title, film.year);
    if (!films.has(key) && films.size < BOX_MAX) films.set(key, film);
  }
  if (films.size) copy.films = [...films.values()];
  const photos = Array.isArray(raw.photos) ? raw.photos.filter((photo): photo is string => typeof photo === "string" && PHOTO.test(photo)) : [];
  if (photos.length) copy.photos = [...new Set(photos)].slice(0, PHOTOS_MAX);
  return Object.keys(copy).length ? copy : undefined;
}

/** What goes to the account: everything but the photos; null when empty. */
export function syncedCopy(copy: CopyDetails | undefined): SyncedCopy | null {
  return cleanCopy({ ...copy, photos: undefined, watched: undefined, films: undefined }) ?? null;
}
export function syncedViewing(copy: CopyDetails | undefined): Viewing | null {
  const clean = cleanCopy({ watched: copy?.watched, films: copy?.films });
  if (!clean) return null;
  // Inside the size the database takes, or the whole sync would be refused.
  while (clean.films && new TextEncoder().encode(JSON.stringify(clean)).length > 10000) {
    if (clean.films.length > 1) clean.films = clean.films.slice(0, -1); else delete clean.films;
  }
  return clean;
}

/** The account's version, with this device's photos kept. */
export function mergeCopy(row: { copy_details?: unknown; viewing?: unknown }, local: CopyDetails | undefined): CopyDetails | undefined {
  const part = (value: unknown) => (value && typeof value === "object" ? value as CopyDetails : {});
  // Without a column the account cannot know: keep this device's.
  const story = "copy_details" in row ? part(row.copy_details) : local;
  const { watched, films } = "viewing" in row ? part(row.viewing) : local ?? {};
  return cleanCopy({ ...story, watched, films, photos: local?.photos });
}

/** A backup's details for a copy already here: fills in what is missing. */
export function fillCopy(here: CopyDetails | undefined, saved: CopyDetails | undefined): CopyDetails | undefined {
  if (!saved) return here;
  if (!here) return saved;
  // A loan in the file may be long over, so it never comes back.
  const missing = (["found", "from", "why", "place", "watched", "films", "photos"] as const).filter((field) => !here[field] && saved[field]);
  return missing.length ? { ...here, ...Object.fromEntries(missing.map((field) => [field, saved[field]])) } : here;
}

export const today = (now = new Date()) => `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
export const isOverdue = (loan: Loan, day = today()) => Boolean(loan.due && loan.due < day);
export function dayText(date: string) {
  const [year, month, day] = date.split("-").map(Number);
  return year ? new Date(year, month - 1, day).toLocaleDateString("en-AU", { day: "numeric", month: "short", year: "numeric" }) : "";
}
/** "Since 3 Mar 2026 · due 1 Apr 2026" */
export function loanText(loan: Loan, day = today()) {
  return [loan.on && `Since ${dayText(loan.on)}`, loan.due && `${isOverdue(loan, day) ? "was due" : "due"} ${dayText(loan.due)}`].filter(Boolean).join(" · ");
}

type Copied = Pick<DiscItem, "copy" | "status">;
/** Out on loan, the ones due back first, then the longest gone. */
export function loansOf<T extends Copied>(items: T[]): T[] {
  return items.filter((item) => item.status === "owned" && item.copy?.lent)
    .sort((a, b) => (a.copy?.lent?.due || "9999").localeCompare(b.copy?.lent?.due || "9999") || (a.copy?.lent?.on || "").localeCompare(b.copy?.lent?.on || ""));
}
export function placesOf(items: Copied[]): string[] {
  const places = new Map<string, string>();
  for (const { copy } of items) if (copy?.place && !places.has(copy.place.toLowerCase())) places.set(copy.place.toLowerCase(), copy.place);
  return [...places.values()].sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
}
/** The Collection's "Where" filter: "All", "lent", or "at:<place>". */
export function isWhere(item: Copied, where: string) {
  if (where === "All") return true;
  if (where === "lent") return Boolean(item.copy?.lent);
  return `at:${item.copy?.place?.toLowerCase()}` === where.toLowerCase();
}
