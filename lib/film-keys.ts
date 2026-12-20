// Shared keys used by the app and by scripts/import-tmdb.mjs.
// Keep these functions byte-for-byte stable: saved ratings, Top Four
// choices and cast/crew credits are all keyed by filmKey().

export function normaliseTitle(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[’'`]/g, "")
    .replace(/[^a-z0-9]+/gi, " ")
    .trim()
    .toLowerCase()
    .replace(/\bneighbour\b/g, "neighbor");
}

export function filmKey(title: string, year?: number) {
  return `${normaliseTitle(title)}::${year ?? ""}`;
}

export function slugify(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}
