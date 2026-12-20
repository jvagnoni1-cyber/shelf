// Which headlines are about the person's own films and labels. Pure, so it
// is tested without a browser.
import type { NewsItem } from "../worker/news";
import { normaliseTitle } from "./film-keys";

/** The film a headline or product is about: "Mystic River 4K Blu-ray" →
 * "mystic river"; "Crime Wave (1985) Blu-ray" → "crime wave" and 1985. */
export function filmOfHeadline(text: string): { title: string; year?: number } {
  let title = text.replace(/\s+[-–]\s+.*$/, "") // product names: "Film (2005) - 4K UHD + …"
    .replace(/\b(4K|Ultra HD|UHD)\b.*$/i, "")
    .replace(/\b(Blu-ray|DVD|Steelbook)\b.*$/i, "")
    .replace(/\s+(\d+(st|nd|rd|th)\s+)?Anniversary\b.*$/i, "")
    .replace(/\b(Limited|Collector'?s|Special|Deluxe|Standard)\s+Edition\b.*$/i, "")
    .trim();
  const year = title.match(/\((\d{4})\)\s*$/);
  if (year) title = title.slice(0, year.index).trim();
  return { title: normaliseTitle(title), year: year ? Number(year[1]) : undefined };
}

export type FilmIndex = Map<string, { years: Set<number>; status: "owned" | "wanted" }>;

/** Whether a headline is about a film the person owns or wants. */
export function matchFilm(text: string, index: FilmIndex): "owned" | "wanted" | undefined {
  const { title, year } = filmOfHeadline(text);
  if (title.length < 2) return undefined;
  const entry = index.get(title);
  if (!entry) return undefined;
  if (year && entry.years.size && !entry.years.has(year)) return undefined;
  return entry.status;
}

/** Whether one of the person's own labels ("The Criterion Collection") is the
 * label a headline names ("Criterion"). */
export function collectsLabel(labels: Set<string>, label: string) {
  const name = label.toLowerCase();
  for (const own of labels) if (own.includes(name)) return true;
  return false;
}

export type NewsFilter = "all" | "sales" | "announcements" | "editions" | "out" | "4k" | "preorders" | "foryou";

export function itemMatches(item: NewsItem, filter: NewsFilter, mine: "owned" | "wanted" | undefined, labels: Set<string>) {
  switch (filter) {
    case "all": return true;
    case "sales": return item.kind === "offer";
    case "announcements": return item.kind === "announcement";
    case "editions": return item.kind === "release" && !item.tags.includes("Out now");
    case "out": return item.tags.includes("Out now");
    case "4k": return item.tags.includes("4K") || item.tags.includes("Anniversary") || item.tags.includes("Restoration");
    case "foryou": return Boolean(mine) || Boolean(item.label && collectsLabel(labels, item.label));
    default: return false;
  }
}

