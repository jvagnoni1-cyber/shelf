// Barcodes on disc cases, and what a shop's product name says about the
// edition. Pure, so it is tested without a browser.
import { labelOf } from "../worker/news";
import { normaliseTitle } from "./film-keys";

/** A barcode as the shared memory keys it: UPC-A (12 digits) becomes its
 * EAN-13 form with a leading 0, so the US and the rest of the world agree.
 * Returns null unless the check digit is right. */
export function normaliseBarcode(raw: string): string | null {
  const digits = raw.replace(/\D/g, "");
  if (![8, 12, 13].includes(digits.length)) return null;
  if (!checkDigitOk(digits)) return null;
  return digits.length === 12 ? `0${digits}` : digits;
}

function checkDigitOk(digits: string) {
  const body = digits.slice(0, -1);
  let sum = 0;
  // Weights 3,1,3,1… from the right of the body (GTIN rule for every length).
  for (let i = 0; i < body.length; i += 1) sum += Number(body[body.length - 1 - i]) * (i % 2 === 0 ? 3 : 1);
  return (10 - (sum % 10)) % 10 === Number(digits[digits.length - 1]);
}

export type ScannedEdition = {
  title: string;
  year?: number;
  format: string;
  packaging: string;
  edition: string;
  label: string;
};

/** Format, packaging, label and the film itself from a product name such as
 * "Dune: Part Two [4K UHD + Blu-ray] (Steelbook)" or
 * "The Thing (1982) Collector's Edition Blu-ray". */
export function editionFromProduct(name: string, brand = ""): ScannedEdition {
  const text = `${name} ${brand}`;
  const format = /\b4K\b|\bUHD\b|ultra ?hd/i.test(text) ? "4K UHD"
    : /\b3D\b/.test(text) ? "3D Blu-ray"
      : /blu-?ray|\bBD\b/i.test(text) ? "Blu-ray"
        : /\bDVD\b/i.test(text) ? "DVD"
          : /\bVHS\b|video ?(cassette|tape)/i.test(text) ? "VHS"
          : "";
  const packaging = /steel ?book/i.test(text) ? "Steelbook"
    : /digi ?book/i.test(text) ? "Digibook"
      : /collector'?s/i.test(text) ? "Collector's Edition"
        : /limited/i.test(text) ? "Limited Edition"
          : /slip ?cover|slip ?case/i.test(text) ? "Slipcover"
            : "Standard";
  const boxed = /box ?set|\btrilogy\b|complete (series|collection)|\d+[- ]film collection/i.test(text);
  const edition = name.match(/\b((?:\d+(?:st|nd|rd|th) )?Anniversary(?: Edition)?|Director'?s Cut|Extended (?:Cut|Edition)|Special Edition|Ultimate (?:Cut|Edition)|Theatrical Cut|Criterion Collection)\b/i)?.[1] ?? "";
  // A known label in the name, else the brand the shop gave.
  const label = labelOf(text) ?? brand.trim().slice(0, 120);
  const film = filmOfProduct(name);
  return { ...film, format: boxed && format !== "4K UHD" && format !== "VHS" ? "Box Set" : format || "Blu-ray", packaging, edition, label };
}

/** The film a product is: brackets and format words go, a year in brackets is
 * kept as the year. */
export function filmOfProduct(name: string): { title: string; year?: number } {
  let year: number | undefined;
  let title = name
    .replace(/\[[^\]]*\]/g, " ")
    .replace(/\(([^)]*)\)/g, (_, inside: string) => {
      const found = inside.match(/\b(19[0-9]{2}|20[0-9]{2})\b/);
      if (found && !year) year = Number(found[1]);
      return " ";
    })
    // Everything from the first format, label or edition word onward. Words
    // that also appear in film names ("The New World", "Limited Partnership")
    // count only after a separator: "Alien - Limited Edition".
    .replace(/\s*(?:[-–:|,/+]\s*)?\b(4K|UHD|Ultra ?HD|Blu-?ray|BD|DVD|VHS|Video ?(?:cassette|tape)|3D|Steel ?book|Digi ?book|Collector'?s Edition|Special Edition|Limited Edition|Widescreen|Full ?screen|Box ?Set|Criterion Collection|\d+(?:st|nd|rd|th) Anniversary|Anniversary Edition|Director'?s Cut|Extended (?:Cut|Edition))\b.*$/i, "")
    .replace(/\s*[-–:|,/+]\s*(Limited|Deluxe|Region\b|Import|Digital|NEW|Sealed)\b.*$/i, "")
    .replace(/[\s\-–:|,/+]+$/, "")
    .trim();
  if (!title) title = name.trim();
  return { title, year };
}

export type LibraryFilm = { title: string; year: number; director: string; genre: string; artworkUrl?: string; discs?: string[] };

/** The library film a product name is about: the same title, the right year
 * when the product gives one, and otherwise the best known. Returns the best
 * match and the other close ones, so the person can pick. */
export function matchLibraryFilm<T extends LibraryFilm>(found: { title: string; year?: number }, films: readonly T[]): { best?: T; others: T[] } {
  const wanted = normaliseTitle(found.title);
  if (wanted.length < 1) return { others: [] };
  const bare = (value: string) => value.replace(/^(the|a|an) /, "");
  const exact = films.filter((film) => {
    const own = normaliseTitle(film.title);
    return own === wanted || bare(own) === bare(wanted);
  });
  let pool = exact;
  if (!pool.length) {
    // "Alien Covenant" for "Alien: Covenant", or a subtitle the shop left off.
    pool = films.filter((film) => {
      const own = bare(normaliseTitle(film.title));
      return own.startsWith(`${bare(wanted)} `) || bare(wanted).startsWith(`${own} `);
    }).slice(0, 8);
  }
  if (!pool.length) return { others: [] };
  const ranked = [...pool].sort((a, b) => {
    if (found.year) {
      const da = Math.abs(a.year - found.year), db = Math.abs(b.year - found.year);
      if (da !== db) return da - db;
    }
    // Films with known disc releases first, then newest.
    const ka = a.discs?.length ? 1 : 0, kb = b.discs?.length ? 1 : 0;
    if (ka !== kb) return kb - ka;
    return b.year - a.year;
  });
  const sure = exact.length > 0 && (exact.length === 1 || Boolean(found.year && ranked[0].year === found.year));
  return sure ? { best: ranked[0], others: ranked.slice(1, 6) } : { others: ranked.slice(0, 6) };
}

// Shop listings start and end with noise: "BRAND NEW Dune Part Two 4K UHD
// Region B FREE POST". Leading noise goes; trailing noise goes with the
// format words in filmOfProduct.
const LISTING_PREFIX = /^(?:(?:brand[ -]new|new|sealed|rare|oop|aus(?:tralian)?|genuine|like new|ex[- ]?rental|\*+|-+)[\s:!*-]*)+/i;

/** One product name from many shop listings for the same barcode: the film
 * most listings agree on, with the format and packaging most of them name.
 * Structured details (eBay item specifics) win when sellers gave them. */
export function nameFromListings(titles: string[], details: { title?: string; format?: string; year?: string; label?: string } = {}): { name: string; brand: string } | null {
  const films = new Map<string, { count: number; title: string }>();
  const formats = new Map<string, number>();
  const packagings = new Map<string, number>();
  for (const raw of titles) {
    const title = raw.replace(LISTING_PREFIX, "").trim();
    if (!title) continue;
    const edition = editionFromProduct(title);
    const film = edition.title.replace(/\s+(region|aus|au|pal|ntsc)\b.*$/i, "").trim();
    const key = normaliseTitle(film);
    if (key.length < 1) continue;
    const entry = films.get(key);
    // Keep the best-written form: the most capitals and punctuation usually
    // means the proper title ("Dune: Part Two" over "dune part two").
    if (entry) { entry.count += 1; if (/[:']/.test(film) && !/[:']/.test(entry.title)) entry.title = film; } else films.set(key, { count: 1, title: film });
    if (/4k|uhd|ultra ?hd|blu-?ray|\bdvd\b|\bvhs\b|\b3d\b/i.test(title)) formats.set(edition.format, (formats.get(edition.format) ?? 0) + 1);
    if (edition.packaging !== "Standard") packagings.set(edition.packaging, (packagings.get(edition.packaging) ?? 0) + 1);
  }
  const top = <K,>(map: Map<K, number>) => [...map.entries()].sort((a, b) => b[1] - a[1])[0];
  const film = details.title?.trim() || [...films.values()].sort((a, b) => b.count - a.count)[0]?.title;
  if (!film) return null;
  const format = details.format?.trim() || top(formats)?.[0] || "";
  // Packaging only when at least half the listings say so.
  const packaging = top(packagings);
  const packed = packaging && packaging[1] * 2 >= titles.length ? packaging[0] : "";
  const year = details.year?.match(/\b(18|19|20)\d{2}\b/)?.[0];
  return { name: [film, year ? `(${year})` : "", format, packed].filter(Boolean).join(" ").slice(0, 300), brand: (details.label ?? "").trim().slice(0, 120) };
}
