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
          : "";
  const packaging = /steel ?book/i.test(text) ? "Steelbook"
    : /digi ?book/i.test(text) ? "Digibook"
      : /collector'?s/i.test(text) ? "Collector's Edition"
        : /limited/i.test(text) ? "Limited Edition"
          : /slip ?cover|slip ?case/i.test(text) ? "Slipcover"
            : "Standard";
  const boxed = /box ?set|\btrilogy\b|complete (series|collection)|\d+[- ]film collection/i.test(text);
  const edition = name.match(/\b((?:\d+(?:st|nd|rd|th) )?Anniversary(?: Edition)?|Director'?s Cut|Extended (?:Cut|Edition)|Special Edition|Ultimate (?:Cut|Edition)|Theatrical Cut|Criterion Collection)\b/i)?.[1] ?? "";
  const label = labelOf(text) ?? "";
  const film = filmOfProduct(name);
  return { ...film, format: boxed && format !== "4K UHD" ? "Box Set" : format || "Blu-ray", packaging, edition, label };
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
    .replace(/\s*(?:[-–:|,/+]\s*)?\b(4K|UHD|Ultra ?HD|Blu-?ray|BD|DVD|3D|Steel ?book|Digi ?book|Collector'?s Edition|Special Edition|Limited Edition|Widescreen|Full ?screen|Box ?Set|Criterion Collection|\d+(?:st|nd|rd|th) Anniversary|Anniversary Edition|Director'?s Cut|Extended (?:Cut|Edition))\b.*$/i, "")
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
