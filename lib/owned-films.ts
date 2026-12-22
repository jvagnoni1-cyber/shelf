// The films in a collection, as opposed to its copies (12.48): a film owned
// twice is one film, and a box set stands for the films inside it.
import type { BoxFilm, CopyDetails } from "./copy-details";
import { cleanCopy } from "./copy-details";
import { filmKey } from "./film-keys";
import type { DiscItem } from "./shelf-types";

export type OwnedCopy = { item: DiscItem; inBox: boolean };
export type OwnedFilm = { key: string; title: string; year?: number; copies: OwnedCopy[]; watched?: string };

const keyOf = (film: { title: string; year?: number }) => filmKey(film.title, film.year);
// A day beats "yes", and a later day beats an earlier one.
const latest = (a: string | undefined, b: string | undefined) => !a || a === "yes" ? (b && b !== "yes" ? b : a ?? b) : !b || b === "yes" || b < a ? a : b;

export function ownedFilms(items: DiscItem[]): OwnedFilm[] {
  const films = new Map<string, OwnedFilm>();
  const add = (film: { title: string; year?: number }, item: DiscItem, inBox: boolean, watched?: string) => {
    const key = keyOf(film), known = films.get(key) ?? { key, title: film.title, year: film.year, copies: [] };
    known.copies.push({ item, inBox });
    known.watched = latest(known.watched, watched);
    films.set(key, known);
  };
  for (const item of items) {
    if (item.status !== "owned") continue;
    if (item.copy?.films) for (const film of item.copy.films) add(film, item, true, film.watched);
    else add(item, item, false, item.copy?.watched);
  }
  return [...films.values()];
}

/** Marks a film watched ("yes" or a day) or not (undefined), wherever it is. */
export function markWatched(items: DiscItem[], key: string, watched: string | undefined): DiscItem[] {
  return items.map((item) => {
    if (item.status !== "owned") return item;
    let copy: CopyDetails | undefined = item.copy;
    if (copy?.films) {
      if (!copy.films.some((film) => keyOf(film) === key)) return item;
      copy = { ...copy, films: copy.films.map((film): BoxFilm => keyOf(film) === key ? { ...film, watched } : film) };
    } else if (keyOf(item) === key) copy = { ...copy, watched };
    else return item;
    return { ...item, copy: cleanCopy(copy) };
  });
}

/** Copies at home: what is out on loan can't be watched tonight. */
export const atHome = (film: OwnedFilm) => film.copies.filter(({ item }) => !item.copy?.lent);

/** One at random, leaving out the recent picks until they are all that's left. */
export function pickFilm<T extends { key: string }>(pool: T[], recent: string[], random = Math.random()): T | undefined {
  const fresh = pool.filter((film) => !recent.includes(film.key));
  const from = fresh.length ? fresh : pool.length > 1 ? pool.filter((film) => film.key !== recent[recent.length - 1]) : pool;
  return from[Math.min(from.length - 1, Math.floor(random * from.length))];
}

export type Doubles = { boxed: OwnedFilm[]; copies: OwnedFilm[]; wanted: { item: DiscItem; box: DiscItem }[] };
/** Films owned more than once: with one of them in a box set, or as separate
 * copies; and wantlist films already in a box on the shelf. */
export function findDoubles(items: DiscItem[]): Doubles {
  const films = ownedFilms(items), byTitle = (a: { title: string }, b: { title: string }) => a.title.localeCompare(b.title);
  const twice = films.filter((film) => film.copies.length > 1).sort(byTitle);
  const byKey = new Map(films.map((film) => [film.key, film]));
  return {
    boxed: twice.filter((film) => film.copies.some((copy) => copy.inBox)),
    copies: twice.filter((film) => !film.copies.some((copy) => copy.inBox)),
    wanted: items.filter((item) => item.status === "wanted").flatMap((item) => {
      const box = byKey.get(keyOf(item))?.copies.find((copy) => copy.inBox);
      return box ? [{ item, box: box.item }] : [];
    }).sort((a, b) => byTitle(a.item, b.item)),
  };
}
export const looksBoxed = (item: Pick<DiscItem, "format" | "title" | "edition" | "copy">) => Boolean(item.copy?.films) || item.format === "Box Set" || /\b(trilogy|quadrilogy|anthology|box ?set|boxset|collection|film set)\b/i.test(`${item.title} ${item.edition}`);

/** The same film all day, whatever else is added or watched: each film gets a
 * number from the day and its own key, and the lowest wins. */
export function dailyPick<T extends { key: string }>(pool: T[], day: string): T | undefined {
  const draw = (key: string) => {
    let hash = 0x811c9dc5;
    for (const char of `${day}|${key}`) hash = Math.imul(hash ^ (char.codePointAt(0) ?? 0), 0x01000193);
    // The last few letters would otherwise barely move the high bits.
    hash = Math.imul(hash ^ (hash >>> 15), 0x2c1b3c6d);
    return (hash ^ (hash >>> 13)) >>> 0;
  };
  return pool.reduce<T | undefined>((best, film) => (!best || draw(film.key) < draw(best.key) ? film : best), undefined);
}

/** Part of a long run of cases, with the one at `index` in it. */
export function shelfWindow<T>(list: T[], index: number, size: number): T[] {
  const from = Math.max(0, Math.min(index - Math.floor(size / 2), list.length - size));
  return list.slice(from, from + size);
}

/** Which cases on Home's first shelf face out: all of a small collection, some
 * of a growing one, so the shelf never looks bare, then only the newest. */
export function facesOut(count: number, index: number, newest: number): boolean {
  return index === newest || count <= 6 || (count <= 18 && Math.abs(index - newest) % 3 === 0);
}
export const sortTitle = (title: string) => title.replace(/^(the|a|an) /i, "");
