// Shared keys used by the app and by scripts/import-tmdb.mjs.
// Keep normaliseTitle and rawFilmKey byte-for-byte stable: saved ratings, Top Four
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

// Films that were in the library twice under different names. The second
// name now points at the first, so anything saved under it (ratings, Top
// Four, poster choices, editions) belongs to the one remaining entry.
export const FILM_KEY_ALIASES: Record<string, string> = {
  "star wars episode iv a new hope::1977": "star wars::1977",
  "kill bill volume 2::2004": "kill bill vol 2::2004",
  "blade runner the final cut::1982": "blade runner::1982",
  "dr strangelove::1964": "dr strangelove or how i learned to stop worrying and love the bomb::1964",
  "life of brian::1979": "monty pythons life of brian::1979",
  "blue is the warmest color::2013": "blue is the warmest colour::2013",
  "the lorax::2012": "dr seuss the lorax::2012",
  "the hunt jagten::2012": "the hunt::2012",
};

export function rawFilmKey(title: string, year?: number) {
  return `${normaliseTitle(title)}::${year ?? ""}`;
}

export function canonicalFilmKey(key: string) {
  return FILM_KEY_ALIASES[key] ?? key;
}

export function filmKey(title: string, year?: number) {
  return canonicalFilmKey(rawFilmKey(title, year));
}

// Saved maps and lists keyed by film: move aliased keys to the kept film.
// A value already saved under the kept film's own key wins.
export function canonicalKeyMap<T>(map: Record<string, T>): Record<string, T> {
  const result: Record<string, T> = {};
  for (const [key, value] of Object.entries(map)) if (!(key in FILM_KEY_ALIASES)) result[key] = value;
  for (const [key, value] of Object.entries(map)) {
    const target = FILM_KEY_ALIASES[key];
    if (target && !(target in result)) result[target] = value;
  }
  return result;
}

export function canonicalKeyList(list: string[]): string[] {
  return [...new Set(list.map(canonicalFilmKey))];
}

export function slugify(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}
