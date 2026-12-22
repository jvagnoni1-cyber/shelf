// The cases of the ten films on the shelf, saved and synced with the shelf so
// other people see "4K UHD, Criterion" on a spine even when the collection
// itself is private. Kept in the shelf's settings as `cases`, by film key.
import type { ShelfBook } from "../components/display-shelf";

export type ShelfCase = Partial<Record<"director" | "format" | "label" | "edition" | "packaging" | "discs" | "catalogue" | "cover", string>>;
const BUNDLED = /^\/posters\/[a-f0-9]{16}\.(jpg|png|webp)$/;

export function shelfCases(books: ShelfBook[]): Record<string, ShelfCase> {
  return Object.fromEntries(books.filter((book) => book.format).map((book) => [book.key, Object.fromEntries(Object.entries({
    director: book.director, format: book.format, label: book.label, edition: book.edition, packaging: book.packaging,
    discs: book.discs ? String(book.discs) : "", catalogue: book.catalogue ? String(book.catalogue) : "",
    // Never someone's own photo: only pictures that ship with Shelf.
    cover: BUNDLED.test(book.coverSrc) ? book.coverSrc : "",
  }).filter((entry) => entry[1])) as ShelfCase]));
}

export function shelfCase(cases: unknown, key: string): ShelfCase | undefined {
  const found = cases && typeof cases === "object" ? (cases as Record<string, unknown>)[key] : undefined;
  if (!found || typeof found !== "object") return undefined;
  const entry = Object.fromEntries(Object.entries(found).filter(([, value]) => typeof value === "string")) as ShelfCase;
  if (entry.cover && !BUNDLED.test(entry.cover)) delete entry.cover;
  return entry;
}
