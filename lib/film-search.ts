import { normaliseTitle } from "./film-keys";

/** Library films for what someone typed: exact title, then without its
 * article, then titles starting with it, then any word. */
export function searchFilms<T extends { title: string; year: number }>(films: readonly T[], term: string, limit = 8): T[] {
  const needle = normaliseTitle(term);
  if (needle.length < 2) return [];
  const out: { film: T; rank: number }[] = [];
  for (const film of films) {
    const title = normaliseTitle(film.title);
    const bare = title.replace(/^(the|a|an) /, "");
    const rank = title === needle ? 0 : bare === needle ? 1 : title.startsWith(needle) || bare.startsWith(needle) ? 2 : ` ${title}`.includes(` ${needle}`) ? 3 : -1;
    if (rank >= 0) out.push({ film, rank });
  }
  return out.sort((a, b) => a.rank - b.rank || b.film.year - a.film.year).slice(0, limit).map((entry) => entry.film);
}
