// Two collections side by side (12.46). Worked out on this device from what
// the other person already shows; nothing about yours is sent anywhere.
import { filmKey } from "./film-keys";

export type Copy = { title: string; year?: number | null; status: "owned" | "wanted"; format?: string | null; label?: string | null; artwork?: string; cover?: string };
export type ComparedFilm = { key: string; title: string; year?: number; mine: Copy[]; theirs: Copy[] };
export type Comparison = Record<"both" | "theyHaveYouWant" | "youHaveTheyWant" | "onlyThem" | "onlyYou", ComparedFilm[]>;

export function compareCollections(mine: Copy[], theirs: Copy[]): Comparison {
  const films = new Map<string, ComparedFilm>();
  const add = (copy: Copy, side: "mine" | "theirs") => {
    const key = filmKey(copy.title, copy.year ?? undefined);
    const film = films.get(key) ?? { key, title: copy.title, year: copy.year ?? undefined, mine: [], theirs: [] };
    film[side].push(copy);
    films.set(key, film);
  };
  mine.forEach((copy) => add(copy, "mine"));
  theirs.forEach((copy) => add(copy, "theirs"));
  const has = (copies: Copy[], status: Copy["status"]) => copies.some((copy) => copy.status === status);
  const out: Comparison = { both: [], theyHaveYouWant: [], youHaveTheyWant: [], onlyThem: [], onlyYou: [] };
  const sortable = (title: string) => title.replace(/^(the|a|an) /i, "");
  for (const film of [...films.values()].sort((a, b) => sortable(a.title).localeCompare(sortable(b.title)))) {
    const iOwn = has(film.mine, "owned"), theyOwn = has(film.theirs, "owned");
    if (iOwn && theyOwn) out.both.push(film);
    else if (theyOwn) { out.onlyThem.push(film); if (has(film.mine, "wanted")) out.theyHaveYouWant.push(film); }
    else if (iOwn) { out.onlyYou.push(film); if (has(film.theirs, "wanted")) out.youHaveTheyWant.push(film); }
  }
  return out;
}

/** "Criterion · Blu-ray": the owned copies of one film, in few words. */
export function describeCopies(copies: Copy[]) {
  return [...new Set(copies.filter((copy) => copy.status === "owned").map((copy) => [copy.label, copy.format].filter(Boolean).join(" · ")).filter(Boolean))].join(", ");
}
