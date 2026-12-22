// The collector's report: what a collection is made of. Pure, so it is tested
// without a browser. Formats and labels count copies; directors, decades and
// genres count films, so owning Heat three times is still one Michael Mann.
import { labelOf } from "../worker/news";
import { directorKey, directorOptions, peopleIn } from "./directors";
import { filmKey } from "./film-keys";
import type { DiscItem } from "./shelf-types";

export type Count = { name: string; count: number };
export type CollectionReport = {
  editions: number;
  films: number;
  directorCount: number;
  formats: Count[]; // in FORMAT_COLOURS order, so a format keeps its place
  directors: (Count & { key: string })[];
  decades: { decade: number; count: number }[]; // every decade in the span, empty ones too
  genres: Count[];
  labels: Count[];
  unlabelled: number;
  best: { item: DiscItem; stars: number }[];
  headline: string;
};

/** One fixed colour per format, whatever else is in the collection. The order
 * keeps neighbours apart for colour-blind readers on Shelf's dark surface. */
export const FORMAT_COLOURS: Record<string, string> = {
  "Blu-ray": "#338ced", VHS: "#e76624", DVD: "#00a888", "4K UHD": "#d28e05", "Box Set": "#e24d8b", "3D Blu-ray": "#0aac23",
};
export const OTHER_COLOUR = "#7c7c84";
const FORMAT_ORDER = Object.keys(FORMAT_COLOURS);

const ranked = (counts: Map<string, number>) => [...counts].map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
const tally = (values: string[]) => {
  const counts = new Map<string, number>();
  for (const value of values) if (value) counts.set(value, (counts.get(value) ?? 0) + 1);
  return counts;
};
// The leader, only when it clearly leads.
export const leader = (list: Count[]) => list.length && (list.length === 1 || list[0].count > list[1].count) ? list[0].name : "";

export function reportOn(all: DiscItem[], starsOf: (id: string) => number = () => 0): CollectionReport {
  const owned = all.filter((item) => item.status === "owned");
  const byFilm = new Map<string, DiscItem>();
  for (const item of owned) {
    const key = filmKey(item.title, item.year);
    const seen = byFilm.get(key);
    // Copies of one film can differ in how much was filled in.
    byFilm.set(key, seen ? { ...seen, director: seen.director || item.director, genre: seen.genre || item.genre } : item);
  }
  const films = [...byFilm.values()];

  const formatCounts = tally(owned.map((item) => FORMAT_COLOURS[item.format] ? item.format : "Other"));
  const formats = [...FORMAT_ORDER, "Other"].filter((name) => formatCounts.has(name)).map((name) => ({ name, count: formatCounts.get(name) as number }));

  const names = new Map(directorOptions(films.map((film) => film.director)).map((name) => [directorKey(name), name]));
  const directors = ranked(tally(films.flatMap((film) => [...new Set(peopleIn(film.director).map((person) => person.key))])))
    .map(({ name: key, count }) => ({ key, name: names.get(key) ?? key, count }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));

  const byDecade = new Map<number, number>();
  for (const film of films) if (film.year) { const decade = Math.floor(film.year / 10) * 10; byDecade.set(decade, (byDecade.get(decade) ?? 0) + 1); }
  const span = [...byDecade.keys()];
  const decades: CollectionReport["decades"] = [];
  if (span.length) for (let decade = Math.min(...span); decade <= Math.max(...span); decade += 10) decades.push({ decade, count: byDecade.get(decade) ?? 0 });

  const genres = ranked(tally(films.map((film) => film.genre.trim())));

  // "criterion", "Criterion" and "The Criterion Collection" are one label.
  const spelling = new Map<string, string>();
  const labelled = owned.map((item) => {
    const text = item.label.trim();
    if (!text) return "";
    const name = labelOf(text) ?? text;
    const key = name.toLowerCase();
    if (!spelling.has(key)) spelling.set(key, name);
    return spelling.get(key) as string;
  });
  const labels = ranked(tally(labelled));

  const best = owned.map((item) => ({ item, stars: starsOf(item.id) })).filter((entry) => entry.stars > 0)
    .sort((a, b) => b.stars - a.stars || b.item.addedAt - a.item.addedAt).slice(0, 4);

  const topFormat = leader([...formats].sort((a, b) => b.count - a.count));
  const topGenre = leader(genres);
  const topDecade = leader([...decades].sort((a, b) => b.count - a.count).map(({ decade, count }) => ({ name: `the ${decade}s`, count })));
  const parts = [topFormat && topFormat !== "Other" && `mostly ${topFormat}`, topGenre && `heavy on ${topGenre.toLowerCase()}`, topDecade && `strongest in ${topDecade}`].filter(Boolean) as string[];
  const sentence = parts.length > 1 ? `${parts.slice(0, -1).join(", ")} and ${parts.at(-1)}` : parts[0] ?? "";
  // Under five films every "mostly" is an accident.
  const headline = films.length >= 5 && sentence ? `${sentence[0].toUpperCase()}${sentence.slice(1)}.` : "";

  return { editions: owned.length, films: films.length, directorCount: directors.length, formats, directors, decades, genres, labels, unlabelled: labelled.filter((name) => !name).length, best, headline };
}

export type Bubble = Count & { x: number; y: number; r: number };

/** Circles whose area matches the count, packed around the biggest one.
 * Coordinates are in a box `width` wide; `height` is what they needed. */
export function packBubbles(list: Count[], width: number, maxRadius: number, gap = 4, flatten = 1.35): { bubbles: Bubble[]; height: number } {
  if (!list.length) return { bubbles: [], height: 0 };
  const top = Math.max(...list.map((entry) => entry.count));
  const placed: Bubble[] = [];
  for (const entry of [...list].sort((a, b) => b.count - a.count)) {
    const r = Math.sqrt(entry.count / top) * maxRadius;
    if (!placed.length) { placed.push({ ...entry, x: 0, y: 0, r }); continue; }
    if (placed.length === 1) { placed.push({ ...entry, x: placed[0].r + gap + r, y: 0, r }); continue; }
    let best: { x: number; y: number; cost: number } | null = null;
    // Touching two circles already down, clear of the rest, nearest the middle.
    for (let i = 0; i < placed.length; i++) for (let j = i + 1; j < placed.length; j++) {
      const a = placed[i], b = placed[j];
      const ra = a.r + r + gap, rb = b.r + r + gap;
      const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy);
      if (!d || d > ra + rb) continue;
      const along = (ra * ra - rb * rb + d * d) / (2 * d);
      const off = Math.sqrt(Math.max(0, ra * ra - along * along));
      for (const side of [1, -1]) {
        const x = a.x + (along * dx - side * off * dy) / d, y = a.y + (along * dy + side * off * dx) / d;
        if (placed.some((other) => Math.hypot(other.x - x, other.y - y) < other.r + r + gap - 0.01)) continue;
        // Wide rather than tall: vertical distance costs more.
        const cost = Math.hypot(x, y * flatten);
        if (!best || cost < best.cost - 0.01) best = { x, y, cost };
      }
    }
    if (best) placed.push({ ...entry, x: best.x, y: best.y, r });
  }
  const left = Math.min(...placed.map((b) => b.x - b.r)), right = Math.max(...placed.map((b) => b.x + b.r));
  const upper = Math.min(...placed.map((b) => b.y - b.r)), lower = Math.max(...placed.map((b) => b.y + b.r));
  const scale = Math.min(1, width / (right - left));
  const pad = (width - (right - left) * scale) / 2;
  return { bubbles: placed.map((b) => ({ ...b, x: (b.x - left) * scale + pad, y: (b.y - upper) * scale, r: b.r * scale })), height: (lower - upper) * scale };
}
