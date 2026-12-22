// Syncing a device's collection with its Shelf account.
//
// The device keeps working from localStorage as before. When signed in, each
// edition is also a row in the account's `editions` table, and the shelf,
// ratings and looks are one `user_state` row. Sync is a three-way merge per
// record: what this device has now, what the account has, and what both had
// at the last sync (the "base": a hash of the record and the server's
// updated_at). Whichever side changed since then wins; if both changed, this
// device wins, except that an edit beats a delete.
//
// Pure functions only: lib/cloud-client.ts does the network calls.
import { gradeFrom } from "./conditions";
import { mergeCopy, syncedCopy, syncedViewing, type SyncedCopy, type Viewing } from "./copy-details";
import type { DiscItem, ItemCondition, ItemGrade, ShelfStatus } from "./shelf-types";

export type EditionRow = {
  id: string;
  status: ShelfStatus;
  title: string;
  year: number | null;
  director: string;
  genre: string;
  format: string;
  packaging: string;
  edition: string;
  region: string;
  label: string;
  cover: string;
  artwork_url: string;
  pressing_year: string;
  country: string;
  disc_count: string;
  extras: string;
  added_at: number;
  price: number | null;
  worth: number | null;
  condition: ItemCondition | null;
  grade?: ItemGrade | null; // only once supabase/grades.sql has been run
  copy_details?: SyncedCopy | null; // only once supabase/copy-details.sql has been run
  viewing?: Viewing | null; // only once supabase/viewing.sql has been run
  source: string;
  bought_on: string;
  notes: string;
  deleted: boolean;
};
export type RemoteEditionRow = EditionRow & { updated_at: string; user_id?: string };

export type StateRow = {
  shelf: string[];
  ratings: Record<string, number>;
  shelf_theme: string;
  bookends: Record<string, unknown>;
  poster_choices: Record<string, string>;
};
export type RemoteStateRow = StateRow & { updated_at: string };

export type SyncBase = { editions: Record<string, { hash: string; at: string }>; state?: { hash: string; at: string } };
export const EMPTY_BASE: SyncBase = { editions: {} };

const clip = (value: unknown, max: number) => (typeof value === "string" ? value : "").slice(0, max);
const money = (value: unknown) => (typeof value === "number" && Number.isFinite(value) && value >= 0 && value < 1e8 ? Math.round(value * 100) / 100 : null);
// Only bundled posters travel with a row. Uploaded photos stay on the device
// they were added on (they live in that device's IndexedDB).
const BUNDLED = /^\/posters\/[a-f0-9]{16}\.(jpg|png|webp)$/;

export function toEditionRow(item: DiscItem, graded = false, storied = false, viewed = false): EditionRow {
  const year = typeof item.year === "number" && Number.isInteger(item.year) && item.year >= 1870 && item.year <= 2100 ? item.year : null;
  return {
    id: clip(item.id, 64),
    status: item.status === "wanted" ? "wanted" : "owned",
    title: clip(item.title, 300) || "Untitled",
    year,
    director: clip(item.director, 300),
    genre: clip(item.genre, 80),
    format: clip(item.format, 80),
    packaging: clip(item.packaging, 80),
    edition: clip(item.edition, 300),
    region: clip(item.region, 40),
    label: clip(item.label, 120),
    cover: BUNDLED.test(item.cover || "") ? (item.cover as string) : "",
    artwork_url: BUNDLED.test(item.artworkUrl) ? item.artworkUrl : "",
    pressing_year: clip(item.pressingYear, 20),
    country: clip(item.country, 80),
    disc_count: clip(item.discCount, 20),
    extras: clip(item.extras, 2000),
    added_at: Number.isFinite(item.addedAt) ? Math.round(item.addedAt) : 0,
    price: money(item.price),
    worth: money(item.value),
    condition: item.condition === "new" || item.condition === "used" ? item.condition : null,
    ...(graded ? { grade: gradeFrom(item.grade, item.condition) ?? null } : {}),
    ...(storied ? { copy_details: syncedCopy(item.copy) } : {}),
    ...(viewed ? { viewing: syncedViewing(item.copy) } : {}),
    source: clip(item.source, 60),
    bought_on: clip(item.date, 20),
    notes: clip(item.notes, 5000),
    deleted: false,
  };
}

// A row back into an item. Keeps this device's uploaded photo when the row
// has no bundled artwork of its own.
export function fromEditionRow(row: EditionRow, local?: DiscItem): DiscItem {
  const keepLocalArt = local && !row.artwork_url && local.artworkUrl && !BUNDLED.test(local.artworkUrl);
  return {
    id: row.id,
    status: row.status === "wanted" ? "wanted" : "owned",
    title: row.title,
    year: row.year ?? undefined,
    director: row.director || "",
    genre: row.genre || "",
    format: row.format || "",
    packaging: row.packaging || "",
    edition: row.edition || "",
    region: row.region || "",
    price: row.price ?? undefined,
    value: row.worth ?? undefined,
    condition: row.condition ?? undefined,
    // Without the column the account cannot know the grade: keep this device's.
    grade: gradeFrom("grade" in row ? row.grade : local?.grade, row.condition),
    source: row.source || undefined,
    date: row.bought_on || "",
    notes: row.notes || "",
    artworkUrl: keepLocalArt ? local.artworkUrl : row.artwork_url || "",
    cover: row.cover || undefined,
    label: row.label || "",
    pressingYear: row.pressing_year || "",
    country: row.country || "",
    discCount: row.disc_count || "",
    extras: row.extras || "",
    addedAt: Number(row.added_at) || 0,
    // The same for its story; photos are only ever this device's.
    copy: mergeCopy(row, local?.copy),
  };
}

// Stable short hash of the synced fields (FNV-1a over sorted JSON).
export function hashOf(value: unknown): string {
  const text = JSON.stringify(sortKeys(value));
  let hash = 0x811c9dc5;
  for (let index = 0; index < text.length; index++) {
    hash ^= text.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(16).padStart(8, "0") + text.length.toString(16);
}
function sortKeys(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(sortKeys);
  if (value && typeof value === "object") return Object.fromEntries(Object.keys(value).sort().map((key) => [key, sortKeys((value as Record<string, unknown>)[key])]));
  return value;
}
const HASHED = ["id", "status", "title", "year", "director", "genre", "format", "packaging", "edition", "region", "label", "cover", "artwork_url", "pressing_year", "country", "disc_count", "extras", "added_at", "price", "worth", "condition", "source", "bought_on", "notes"] as const;
// Only the columns an edition is made of: a row from the account has others
// (its owner, anything added later) that this device's version doesn't.
export const rowHash = (row: EditionRow) => hashOf(hashed(row));
function hashed(row: EditionRow) {
  const fields: Record<string, unknown> = Object.fromEntries(HASHED.map((name) => [name, row[name]]));
  // Left out when empty, so rows from before these columns hash the same.
  if (row.grade) fields.grade = row.grade;
  if (row.copy_details) fields.copy_details = row.copy_details;
  if (row.viewing) fields.viewing = row.viewing;
  return fields;
}
// Before 12.47 the owner's id was hashed too for rows that came down, so they
// looked changed here and were sent back over newer edits.
const oldPulledHash = (row: EditionRow, owner?: string) => (owner ? hashOf({ ...hashed(row), user_id: owner }) : "");
const later = (a: string, b: string) => Date.parse(a) > Date.parse(b);

export type EditionMerge = {
  items: DiscItem[];
  // Rows to send up; the base for each is set once the server answers.
  upserts: EditionRow[];
  base: SyncBase["editions"];
  pulled: number;
};

export function mergeEditions(local: DiscItem[], remote: RemoteEditionRow[], base: SyncBase["editions"]): EditionMerge {
  const localById = new Map(local.map((item) => [item.id, item]));
  const remoteById = new Map(remote.map((row) => [row.id, row]));
  const ids = new Set([...localById.keys(), ...remoteById.keys(), ...Object.keys(base)]);
  // Sending a column the database lacks would fail the whole sync, so grades
  // go up only after a row has come down with one.
  const graded = remote.some((row) => "grade" in row);
  const storied = remote.some((row) => "copy_details" in row);
  const viewed = remote.some((row) => "viewing" in row);
  const nextBase: SyncBase["editions"] = {};
  const upserts: EditionRow[] = [];
  const taken = new Map<string, DiscItem | null>(); // id -> remote version (null = removed)
  let pulled = 0;

  for (const id of ids) {
    const L = localById.get(id);
    const R = remoteById.get(id);
    const B = base[id];
    const lRow = L ? toEditionRow(L, graded, storied, viewed) : null;
    const lHash = lRow ? rowHash(lRow) : null;
    const rLive = R && !R.deleted ? R : null;
    const rHash = rLive ? rowHash(rLive) : null;
    const localChanged = B ? lHash !== B.hash && !(lRow && B.hash === oldPulledHash(lRow, R?.user_id)) : Boolean(L);
    const remoteChanged = B ? Boolean(R && later(R.updated_at, B.at)) : Boolean(rLive);

    if (lHash !== null && lHash === rHash) { // Same on both sides already.
      nextBase[id] = { hash: lHash, at: (R as RemoteEditionRow).updated_at };
      continue;
    }
    if (localChanged && (!remoteChanged || L)) {
      if (lRow) upserts.push(lRow);
      else if (rLive) upserts.push({ ...toEditionRow(fromEditionRow(rLive), graded), deleted: true, price: null, worth: null, notes: "", source: "", bought_on: "", condition: null, ...(graded ? { grade: null } : {}), ...(storied ? { copy_details: null } : {}), ...(viewed ? { viewing: null } : {}) });
      continue;
    }
    if (remoteChanged) {
      if (rLive) {
        const item = fromEditionRow(rLive, L);
        taken.set(id, item);
        // Of what was kept, not what came: anything this version drops must
        // not look like a change made here and be sent back without it.
        nextBase[id] = { hash: rowHash(toEditionRow(item, graded, storied, viewed)), at: rLive.updated_at };
      }
      else taken.set(id, null);
      pulled++;
      continue;
    }
    // Neither side changed.
    if (B && L) nextBase[id] = { hash: lHash as string, at: B.at };
  }

  const items: DiscItem[] = [];
  for (const item of local) {
    if (!taken.has(item.id)) items.push(item);
    else if (taken.get(item.id)) items.push(taken.get(item.id) as DiscItem);
  }
  for (const [id, item] of taken) if (item && !localById.has(id)) items.push(item);
  return { items, upserts, base: nextBase, pulled };
}

// `cases` (lib/shelf-cases.ts) is worked out from the collection, not chosen,
// so it never counts as a change: otherwise a device not opened for a while
// would look changed and overwrite a newer shelf.
export function stateHash(state: StateRow) {
  const bookends = { ...state.bookends };
  delete bookends.cases;
  return hashOf({ shelf: state.shelf, ratings: state.ratings, shelf_theme: state.shelf_theme, bookends, poster_choices: state.poster_choices });
}

// One record: push this device's, take the account's, or nothing.
export function mergeState(local: StateRow, remote: RemoteStateRow | null, base?: { hash: string; at: string }): "push" | "pull" | "none" {
  const lHash = stateHash(local);
  if (!remote) return "push";
  if (lHash === stateHash(remote)) return "none";
  const localChanged = base ? lHash !== base.hash : true;
  const remoteChanged = base ? later(remote.updated_at, base.at) : true;
  if (!base) {
    // First sync on this device: an empty device takes the account's state.
    const empty = !local.shelf.length && !Object.keys(local.ratings).length;
    return empty ? "pull" : "push";
  }
  if (localChanged) return "push";
  return remoteChanged ? "pull" : "none";
}

/** Both sides agree on everything chosen, but the account's case details are
 * missing or old: safe to send, as nothing else differs. */
export function casesAreOld(local: StateRow, remote: RemoteStateRow | null): boolean {
  return Boolean(remote && local.bookends?.cases) && stateHash(local) === stateHash(remote as StateRow) && hashOf(local.bookends.cases) !== hashOf(remote?.bookends?.cases ?? null);
}

export const USERNAME = /^[a-z0-9_]{3,20}$/;
export function usernameProblem(name: string) {
  if (name.length < 3) return "At least 3 characters.";
  if (name.length > 20) return "At most 20 characters.";
  if (!USERNAME.test(name)) return "Use lower-case letters, numbers and _ only.";
  return "";
}
