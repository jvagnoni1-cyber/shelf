// Coming soon: discs that have been announced with a release date, read out of
// label news. Pure and shared by the Worker (which reads the feed) and the app
// (which remembers and shows them), so it is tested without either.
import { normaliseTitle } from "./film-keys";

export type Upcoming = {
  id: string;
  title: string;
  year?: number;
  label: string;
  australian: boolean;
  uhd: boolean;
  /** "2027-02-16", "2027-03" or "2027": only as exact as the announcement. */
  when: string;
  /** "Early", "Mid" or "Late", when that is all the label said. */
  part?: string;
  url: string;
  announced: string; // ISO
};

const MONTHS = ["january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december"];
const MONTH = `(${MONTHS.join("|")})`;
const two = (value: number) => String(value).padStart(2, "0");
const partOf = (word = "") => /^earl/i.test(word) ? "Early" : /^mid/i.test(word) ? "Mid" : /^late/i.test(word) ? "Late" : undefined;

/** The year a month falls in when the announcement leaves it out: the next one
 * to come, allowing for news published just after the date. */
function yearFor(month: number, day: number, announced: Date) {
  const year = announced.getUTCFullYear();
  return Date.UTC(year, month, day) < announced.getTime() - 45 * 86400000 ? year + 1 : year;
}

/** The release date in a sentence about the disc (never about a cinema run). */
export function releaseDate(text: string, announced: Date): Pick<Upcoming, "when" | "part"> | null {
  for (const sentence of text.split(/(?<=[a-z0-9)]\.)\s+(?=[A-Z])/)) {
    if (!/\b(market|marker|purchase|blu-ray|dvd|sold|stores?|street)\b/i.test(sentence) || /\b(theat(er|re)s?|theatrical|cinemas?|screenings?|screening)\b/i.test(sentence)) continue;
    const exact = sentence.match(new RegExp(`\\b(?:on|arrive|blu-ray|dvd)\\s+${MONTH} (\\d{1,2})(?:st|nd|rd|th)?\\b(?:,? (20\\d\\d))?`, "i"));
    if (exact) {
      const month = MONTHS.indexOf(exact[1].toLowerCase()), day = Number(exact[2]);
      if (day >= 1 && day <= 31) return { when: `${exact[3] ?? yearFor(month, day, announced)}-${two(month + 1)}-${two(day)}` };
    }
    const month = sentence.match(new RegExp(`\\bin (?:(early|mid|later?)[- ])?${MONTH}\\b(?:,? (20\\d\\d))?`, "i"));
    if (month) {
      const index = MONTHS.indexOf(month[2].toLowerCase());
      return { when: `${month[3] ?? yearFor(index, 28, announced)}-${two(index + 1)}`, part: partOf(month[1]) };
    }
    const year = sentence.match(/\bin (?:(early|mid|later?)[- ])?(?:the (first|second) half of )?(20\d\d)\b/i);
    if (year) return { when: year[3], part: partOf(year[1]) ?? (year[2] ? (/first/i.test(year[2]) ? "Early" : "Late") : undefined) };
    const next = sentence.match(/\b(early|mid|late) next year\b/i);
    if (next) return { when: String(announced.getUTCFullYear() + 1), part: partOf(next[1]) };
  }
  return null;
}

const tidyTitle = (text: string) => text.replace(/\s*\(UPDATED\)\s*$/i, "")
  .replace(/\s+(?:\d+(?:st|nd|rd|th) Anniversary\s+)?(?:(?:Limited|Collector['’]?s|Special|Standard|Deluxe)\s+Edition\s+)?(?:4K(?: Blu-ray)?|Blu-ray|DVD)\b.*$/i, "")
  .trim();

/** Every disc one announcement dates: one film, or a label's monthly list. */
export function upcomingFrom(entry: { title: string; text: string; url: string; date: string }, shortLabel: (text: string) => string | undefined): Upcoming[] {
  const announced = new Date(entry.date);
  if (!Number.isFinite(announced.getTime()) || /^this week on|^blu-ray sales|giveaway|contest/i.test(entry.title)) return [];
  // "British distributors 88 Films have added…": who is releasing it.
  const subject = entry.text.match(/^(?:([A-Z][a-z]+) (?:label|distributor|company)s? )?(.{2,45}?) (?:has|have|is|are|will|plans?)\b/);
  if (!subject) return [];
  const label = shortLabel(subject[2]) ?? subject[2].replace(/^The /, "").replace(/ \([A-Z]+\)$/, "").replace(/ (?:Pictures )?Home (?:Entertainment|Video|Media Distribution)$/, "");
  const australian = subject[1] === "Australian" || /^(Imprint|Via Vision|Umbrella|Madman|Roadshow)$/.test(label);

  const list = entry.text.match(/\b(?:they are|films|titles|releases): (.+)$/i)?.[1];
  const batch = entry.title.match(new RegExp(`\\b${MONTH} (?:releases|titles|slate|line-?up)`, "i"));
  let date = releaseDate(entry.text, announced);
  if (!date && batch) {
    const month = MONTHS.indexOf(batch[1].toLowerCase());
    date = { when: `${yearFor(month, 28, announced)}-${two(month + 1)}` };
  }
  if (!date) return [];

  const films: { title: string; year?: number }[] = [];
  if (list) for (const match of list.matchAll(/(?:^|\), (?:and )?|\) and )(.+?) \((\d{4})(?:-\d{4})?(?=\))/g)) films.push({ title: match[1].trim(), year: Number(match[2]) });
  if (!films.length) {
    if (!/\b(4K|Blu-ray|DVD|SteelBook)\b/i.test(entry.title) || batch || /\b(announc|reveal|heading to|releases\b)/i.test(entry.title)) return [];
    let title = tidyTitle(entry.title);
    const own = title.match(/^(.*) \((\d{4})\)$/);
    if (own) title = own[1];
    if (!title) return [];
    films.push({ title, year: Number(own?.[2] ?? entry.text.match(/\((\d{4})(?:-\d{4})?\)/)?.[1]) || undefined });
  }
  const uhd = !list && /\b4K\b/i.test(entry.title);
  return films.map((film) => ({ ...film, id: `${normaliseTitle(film.title)}|${film.year ?? ""}|${normaliseTitle(label)}`, label, australian, uhd, ...date, url: entry.url, announced: entry.date }));
}

/** Still to come (or as good as) on a given day, "2026-12-22". */
export function isAhead(disc: Pick<Upcoming, "when" | "part">, today: string) {
  if (disc.when.length === 4 && disc.part === "Early") return `${disc.when}-06` >= today.slice(0, 7);
  return disc.when >= today.slice(0, disc.when.length);
}

const exactness = (disc: Upcoming) => disc.when.length * 2 + (disc.part ? 1 : 0);

/** One entry per disc from newer and older announcements. The most exact date
 * wins; between equals, the latest word does. Past releases drop off. */
export function mergeUpcoming(lists: Upcoming[][], today: string, cap = 500): Upcoming[] {
  const byId = new Map<string, Upcoming>();
  for (const disc of lists.flat()) {
    if (typeof disc?.id !== "string" || typeof disc.title !== "string" || typeof disc.when !== "string" || !/^https:\/\//.test(disc.url)) continue;
    const known = byId.get(disc.id);
    if (!known) { byId.set(disc.id, disc); continue; }
    const better = exactness(disc) > exactness(known) || (exactness(disc) === exactness(known) && disc.announced > known.announced) ? disc : known;
    byId.set(disc.id, { ...better, uhd: known.uhd || disc.uhd });
  }
  return [...byId.values()].filter((disc) => isAhead(disc, today)).sort(byDate).slice(0, cap);
}

const sortKey = (disc: Upcoming) => {
  const part = disc.part === "Early" ? "10" : disc.part === "Mid" ? "15" : disc.part === "Late" ? "28" : "31";
  if (disc.when.length === 10) return disc.when;
  if (disc.when.length === 7) return `${disc.when}-${part}x`;
  return `${disc.when}-99-${part}`; // a bare year goes after its months
};
const byDate = (a: Upcoming, b: Upcoming) => sortKey(a).localeCompare(sortKey(b)) || a.title.localeCompare(b.title);

const monthName = (index: number) => `${MONTHS[index][0].toUpperCase()}${MONTHS[index].slice(1)}`;
export function dateText(disc: Pick<Upcoming, "when" | "part">) {
  const [year, month, day] = disc.when.split("-").map(Number);
  if (day) return `${day} ${monthName(month - 1).slice(0, 3)}`;
  if (month) return disc.part ? `${disc.part} ${monthName(month - 1).slice(0, 3)}` : monthName(month - 1);
  return disc.part ? `${disc.part} ${year}` : String(year);
}

/** Months in order, then "Later in 2027" for dates no closer than a year. */
export function byMonth<T extends Upcoming>(discs: T[]): { id: string; name: string; discs: T[] }[] {
  const groups = new Map<string, { id: string; name: string; discs: T[] }>();
  for (const disc of discs) {
    const id = disc.when.slice(0, 7);
    const [year, month] = id.split("-").map(Number);
    const group = groups.get(id) ?? { id, name: month ? `${monthName(month - 1)} ${year}` : `${year}, month to be confirmed`, discs: [] as T[] };
    group.discs.push(disc);
    groups.set(id, group);
  }
  return [...groups.values()];
}
