// Bulk import from a spreadsheet (CSV). Pure, so it is tested without a
// browser: read the file, work out which column is which, and turn each row
// into an edition. Matching rows to the film library happens in the page.
import { editionFromProduct, normaliseBarcode, type LibraryFilm } from "./barcode-match";
import { filmKey, normaliseTitle } from "./film-keys";

export const IMPORT_ROW_LIMIT = 5000;

/** Rows of cells. Handles quotes, doubled quotes, line breaks inside quotes,
 * a byte-order mark, and comma, semicolon or tab separators (Excel in many
 * countries saves with semicolons). */
export function parseCsv(text: string): string[][] {
  const source = text.replace(/^\uFEFF/, "");
  const firstLine = source.slice(0, source.search(/\r?\n|$/));
  const counts = { ",": 0, ";": 0, "\t": 0 } as Record<string, number>;
  let quoted = false;
  for (const char of firstLine) {
    if (char === "\"") quoted = !quoted;
    else if (!quoted && char in counts) counts[char] += 1;
  }
  const separator = Object.entries(counts).sort((a, b) => b[1] - a[1])[0][1] > 0 ? Object.entries(counts).sort((a, b) => b[1] - a[1])[0][0] : ",";
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let inQuotes = false;
  for (let i = 0; i < source.length; i += 1) {
    const char = source[i];
    if (inQuotes) {
      if (char === "\"") {
        if (source[i + 1] === "\"") { cell += "\""; i += 1; } else inQuotes = false;
      } else cell += char;
    } else if (char === "\"" && cell.trim() === "") {
      inQuotes = true;
      cell = "";
    } else if (char === separator) {
      row.push(cell);
      cell = "";
    } else if (char === "\n" || char === "\r") {
      if (char === "\r" && source[i + 1] === "\n") i += 1;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else cell += char;
  }
  if (cell !== "" || row.length) { row.push(cell); rows.push(row); }
  return rows.map((cells) => cells.map((value) => value.trim())).filter((cells) => cells.some(Boolean));
}

export type ImportField = "title" | "year" | "format" | "packaging" | "edition" | "label" | "director" | "genre" | "region" | "price" | "value" | "condition" | "source" | "date" | "notes" | "status" | "rating" | "barcode" | "country" | "discs" | "extras" | "pressingYear";

// Heading words for each field, most specific first. Includes Shelf's own
// export, CLZ Movies, Blu-ray.com, Letterboxd and plain spreadsheets.
const HEADINGS: [ImportField, RegExp][] = [
  ["barcode", /^(barcode|upc|ean|gtin|upc ?\/ ?ean|isbn)$/],
  ["pressingYear", /^(pressing year|release date \(disc\)|disc year)$/],
  ["year", /^(year|release year|film year|movie year|yr|released)$/],
  ["title", /^(title|film|movie|name|film title|movie title|item|product|product name)$/],
  ["format", /^(format|media|media type|disc type|type|disc format|formats)$/],
  ["packaging", /^(packaging|package|case|case type|packaging type)$/],
  ["edition", /^(edition|version|release|edition name|cut)$/],
  ["label", /^(label|studio|publisher|distributor|brand|company)$/],
  ["director", /^(director|directors|directed by)$/],
  ["genre", /^(genre|genres|category)$/],
  ["region", /^(region|regions|region code|zone)$/],
  ["value", /^(worth|worth now|value|current value|market value|est\.? value|estimated value)( \(\w+\))?$/],
  ["price", /^(price|price paid|paid|cost|purchase price|amount|price \(\w+\)|target price)( \(\w+\))?$/],
  ["condition", /^(condition|state|new \/ used|new or used)$/],
  ["source", /^(bought from|store|shop|retailer|seller|source|purchased from|where bought|purchase store)$/],
  ["date", /^(date|date bought|purchase date|date purchased|purchased|bought|date added|added|acquired)$/],
  ["notes", /^(notes|note|comments|comment|my notes|description)$/],
  ["status", /^(status|list|shelf|collection status|owned|own)$/],
  ["rating", /^(rating|my rating|edition rating|stars|score|personal rating)$/],
  ["country", /^(country|country of release)$/],
  ["discs", /^(discs|disc count|number of discs|no\.? of discs|# discs)$/],
  ["extras", /^(special features|extras|features|bonus features)$/],
];

export type ColumnMap = Partial<Record<ImportField, number>>;

/** Which column holds which field. Returns the map and whether the first row
 * was a heading row; a file with no headings is read as titles in the first
 * column and, where it looks like one, a year in the second. */
export function detectColumns(rows: string[][]): { map: ColumnMap; hasHeadings: boolean } {
  const first = rows[0] ?? [];
  const map: ColumnMap = {};
  first.forEach((raw, index) => {
    const heading = raw.toLowerCase().replace(/[_*:]+/g, " ").replace(/\s+/g, " ").trim();
    for (const [field, pattern] of HEADINGS) {
      if (map[field] === undefined && pattern.test(heading)) { map[field] = index; break; }
    }
  });
  if (map.title !== undefined) return { map, hasHeadings: true };
  // No recognisable headings: titles first, then a year if column 2 is years.
  const looksLikeYears = rows.slice(0, 10).every((row) => !row[1] || /^(18|19|20)\d{2}$/.test(row[1]));
  return { map: { title: 0, ...(rows.some((row) => row[1]) && looksLikeYears ? { year: 1 } : {}) }, hasHeadings: false };
}

export type ImportRow = {
  line: number; // 1-based line in the file, for messages
  rawTitle: string; // as written in the file
  title: string; // with format words and brackets taken out
  year?: number;
  format: string;
  packaging: string;
  edition: string;
  label: string;
  director: string;
  genre: string;
  region: string;
  price?: number;
  value?: number;
  condition?: "new" | "used";
  source: string;
  date: string;
  notes: string;
  status?: "owned" | "wanted";
  rating?: number; // 0.5–5 stars
  barcode?: string;
  country: string;
  discs: string;
  extras: string;
  pressingYear: string;
};

const FORMAT_WORDS: [string, RegExp][] = [
  ["4K UHD", /\b4k\b|\buhd\b|ultra ?hd/i],
  ["3D Blu-ray", /\b3d\b/i],
  ["Blu-ray", /blu-?ray|\bbd\b|\bbrd\b/i],
  ["DVD", /\bdvd\b/i],
  ["Box Set", /box ?set/i],
];

export function formatFrom(text: string): string {
  return FORMAT_WORDS.find(([, pattern]) => pattern.test(text))?.[0] ?? "";
}

const PACKAGINGS: [string, RegExp][] = [
  ["Steelbook", /steel ?book/i],
  ["Digibook", /digi ?book|digipak|digipack/i],
  ["Collector's Edition", /collector/i],
  ["Limited Edition", /limited/i],
  ["Slipcover", /slip ?(cover|case)/i],
];

/** Money in any common form: "$24.99", "A$24,99", "AUD 24.99", "24". */
export function moneyFrom(text: string): number | undefined {
  let clean = text.replace(/[^\d.,-]/g, "");
  if (!clean) return undefined;
  // "24,99" (comma decimal) vs "1,024.99" (thousands).
  if (/,\d{1,2}$/.test(clean) && !/\.\d/.test(clean)) clean = clean.replace(/\./g, "").replace(",", ".");
  else clean = clean.replace(/,/g, "");
  const value = Number(clean);
  return Number.isFinite(value) && value >= 0 && value < 1_000_000 ? Math.round(value * 100) / 100 : undefined;
}

const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
const pad = (value: number) => String(value).padStart(2, "0");
const validDate = (y: number, m: number, d: number) => y > 1900 && y < 2200 && m >= 1 && m <= 12 && d >= 1 && d <= 31 ? `${y}-${pad(m)}-${pad(d)}` : "";

/** A date as YYYY-MM-DD. Day-first when it could be either (Australia). */
export function dateFrom(text: string): string {
  const value = text.trim();
  let match = value.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/);
  if (match) return validDate(+match[1], +match[2], +match[3]);
  match = value.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{2,4})$/);
  if (match) {
    let [a, b, y] = [+match[1], +match[2], +match[3]];
    if (y < 100) y += y > 50 ? 1900 : 2000;
    // Month-first only when the first number cannot be a month... or day-first.
    if (b > 12 && a <= 12) [a, b] = [b, a];
    return validDate(y, b, a);
  }
  match = value.match(/^(\d{1,2})\s+([a-z]{3})[a-z]*\.?,?\s+(\d{4})$/i) ?? null;
  if (match) return validDate(+match[3], MONTHS.indexOf(match[2].toLowerCase()) + 1, +match[1]);
  match = value.match(/^([a-z]{3})[a-z]*\.?\s+(\d{1,2}),?\s+(\d{4})$/i);
  if (match) return validDate(+match[3], MONTHS.indexOf(match[1].toLowerCase()) + 1, +match[2]);
  return "";
}

function statusFrom(text: string): "owned" | "wanted" | undefined {
  const value = text.trim().toLowerCase();
  if (!value) return undefined;
  if (/want|wish|looking|need|to buy|watchlist/.test(value)) return "wanted";
  if (/own|have|collection|yes|^y$|true|^1$|in collection/.test(value)) return "owned";
  if (/^(no|n|false|0)$/.test(value)) return "wanted";
  return undefined;
}

/** Ratings out of 5 (or 10, or 100) as Shelf's half stars. */
function ratingFrom(text: string): number | undefined {
  const value = Number(text.replace(",", ".").replace(/[^\d.]/g, ""));
  if (!Number.isFinite(value) || value <= 0) return undefined;
  const outOfFive = value > 10 ? value / 20 : value > 5 ? value / 2 : value;
  return Math.min(5, Math.max(0.5, Math.round(outOfFive * 2) / 2));
}

/** Turns the file's rows into editions. Rows without a title are dropped. */
export function rowsFromCsv(rows: string[][], map: ColumnMap, hasHeadings: boolean): ImportRow[] {
  const cell = (row: string[], field: ImportField) => (map[field] !== undefined ? row[map[field]!] ?? "" : "").trim();
  const out: ImportRow[] = [];
  rows.slice(hasHeadings ? 1 : 0, (hasHeadings ? 1 : 0) + IMPORT_ROW_LIMIT).forEach((row, index) => {
    const rawTitle = cell(row, "title");
    if (!rawTitle) return;
    // A title such as "Alien (1979) [4K Steelbook]" carries format and year
    // too. Plain titles are left exactly as typed.
    const hinted = /[[(]|\b(4k|uhd|ultra ?hd|blu-?ray|dvd|steel ?book|3d|box ?set)\b/i.test(rawTitle);
    const fromTitle = hinted ? editionFromProduct(rawTitle) : { title: rawTitle, year: undefined, format: "", packaging: "Standard", edition: "", label: "" };
    const formatText = cell(row, "format");
    const packagingText = `${cell(row, "packaging")} ${formatText} ${cell(row, "edition")}`;
    const yearText = cell(row, "year").match(/\b(18|19|20)\d{2}\b/)?.[0];
    const titleHasFormat = fromTitle.title !== rawTitle.trim();
    const format = formatFrom(formatText) || (titleHasFormat ? fromTitle.format : "") || "Blu-ray";
    const packaging = PACKAGINGS.find(([, pattern]) => pattern.test(packagingText))?.[0] ?? (titleHasFormat && fromTitle.packaging !== "Standard" ? fromTitle.packaging : "Standard");
    const condition = cell(row, "condition").toLowerCase();
    const barcode = normaliseBarcode(cell(row, "barcode")) ?? undefined;
    out.push({
      line: index + (hasHeadings ? 2 : 1),
      rawTitle: rawTitle.slice(0, 300),
      title: fromTitle.title.slice(0, 300),
      year: yearText ? Number(yearText) : fromTitle.year,
      format,
      packaging,
      edition: (cell(row, "edition") || fromTitle.edition).slice(0, 300),
      label: (cell(row, "label") || fromTitle.label).slice(0, 120),
      director: cell(row, "director").slice(0, 300),
      genre: cell(row, "genre").split(/[,;/|]/)[0].trim().slice(0, 80),
      region: cell(row, "region").replace(/^region\s*/i, "").slice(0, 40),
      price: moneyFrom(cell(row, "price")),
      value: moneyFrom(cell(row, "value")),
      condition: /^(new|sealed|mint)/.test(condition) ? "new" : /used|second|pre-?owned|good|fair|very good|like new/.test(condition) ? "used" : undefined,
      source: cell(row, "source").slice(0, 60),
      date: dateFrom(cell(row, "date")),
      notes: cell(row, "notes").slice(0, 2000),
      status: statusFrom(cell(row, "status")),
      rating: map.rating !== undefined ? ratingFrom(cell(row, "rating")) : undefined,
      barcode,
      country: cell(row, "country").slice(0, 80),
      discs: cell(row, "discs").slice(0, 20),
      extras: cell(row, "extras").slice(0, 2000),
      pressingYear: cell(row, "pressingYear").slice(0, 20),
    });
  });
  return out;
}

export const FIELD_NAMES: Record<ImportField, string> = {
  title: "Title", year: "Year", format: "Format", packaging: "Packaging", edition: "Edition", label: "Label", director: "Director", genre: "Genre", region: "Region",
  price: "Price paid", value: "Worth", condition: "Condition", source: "Bought from", date: "Date bought", notes: "Notes", status: "Collection or wantlist", rating: "Edition rating",
  barcode: "Barcode", country: "Country", discs: "Discs", extras: "Special features", pressingYear: "Pressing year",
};

/** A starter spreadsheet for people with no file of their own. */
export const TEMPLATE_CSV = [
  "Title,Year,Format,Packaging,Label,Price paid,Date bought,Bought from,Notes",
  "Seven Samurai,1954,Blu-ray,Standard,Criterion,39.95,2025-03-14,JB Hi-Fi,",
  "Dune: Part Two,2024,4K UHD,Steelbook,,49.99,2024-06-01,Amazon,Gift from Sam",
  "Alien,1979,4K UHD,Standard,,,,,",
].join("\r\n");

// ---------------------------------------------------------------- matching

export type PlannedRow<T> = { row: ImportRow; film?: T; guessed: boolean; status: "owned" | "wanted"; skip?: "already" | "repeat" };

export type Existing = { status: "owned" | "wanted"; title: string; year?: number; format: string };

const bare = (title: string) => normaliseTitle(title).replace(/^(the|a|an) /, "");

export function planImport<T extends LibraryFilm>(rows: ImportRow[], films: readonly T[], existing: Existing[], fallback: "owned" | "wanted"): PlannedRow<T>[] {
  const index = new Map<string, T[]>();
  for (const film of films) {
    const key = bare(film.title);
    const list = index.get(key);
    if (list) list.push(film); else index.set(key, [film]);
  }
  const owned = new Set(existing.map((item) => `${item.status}|${filmKey(item.title, item.year)}|${item.format}`));
  const first = new Map<string, PlannedRow<T>>();
  return rows.map((row) => {
    const candidates = index.get(bare(row.rawTitle)) ?? index.get(bare(row.title)) ?? [];
    let film: T | undefined;
    let guessed = false;
    if (row.year) film = candidates.find((candidate) => candidate.year === row.year) ?? candidates.find((candidate) => Math.abs(candidate.year - row.year!) <= 1);
    else if (candidates.length === 1) film = candidates[0];
    else if (candidates.length > 1) {
      // No year to decide: the library lists the best-known film of a name
      // first (its hand-picked films come before the later expansions).
      film = candidates[0];
      guessed = true;
    }
    const status = row.status ?? fallback;
    const key = `${status}|${filmKey(film?.title ?? row.title, film?.year ?? row.year)}|${row.format}`;
    const planned: PlannedRow<T> = { row, film, guessed, status };
    if (owned.has(key)) planned.skip = "already";
    else if (first.has(key)) {
      // The same edition twice in the file: keep whichever row says more.
      const earlier = first.get(key)!;
      if (filled(row) > filled(earlier.row)) { earlier.skip = "repeat"; first.set(key, planned); } else planned.skip = "repeat";
    } else first.set(key, planned);
    return planned;
  });
}

const filled = (row: ImportRow) => [row.price, row.value, row.date, row.notes, row.label, row.edition, row.source, row.condition, row.barcode].filter((value) => value !== undefined && value !== "").length;

