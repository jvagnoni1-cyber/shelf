// One name per director in filters. The library's credits come from several
// sources, so the same person appears with and without accents, with different
// punctuation, and pairs appear in either order ("A and B", "B and A").

const ALIASES: Record<string, string> = {
  alejandroginarritu: "alejandrogonzalezinarritu",
};

const ACCENTS = /[\u0300-\u036f]/g;
const cache = new Map<string, { name: string; key: string }[]>();

export function directorKey(name: string) {
  const folded = name.normalize("NFD").replace(ACCENTS, "").toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
  return ALIASES[folded] ?? folded;
}

/** Each person credited in "A and B" (or "A & B"), with a spelling-proof key. */
export function peopleIn(credit: string) {
  let people = cache.get(credit);
  if (!people) {
    const parts = credit.split(/\s+(?:and|&)\s+/i).map((part) => part.trim()).filter(Boolean);
    // "Joel and Ethan Coen": a lone first name borrows the surname after it.
    const surname = parts.at(-1)?.split(" ").slice(1).join(" ");
    people = parts.map((name, index) => index < parts.length - 1 && !name.includes(" ") && surname ? `${name} ${surname}` : name).map((name) => ({ name, key: directorKey(name) })).filter((person) => person.key);
    cache.set(credit, people);
  }
  return people;
}

/** Filter options: one entry per person, in the accented spelling if any, else the commonest. */
export function directorOptions(credits: string[]): string[] {
  const spellings = new Map<string, Map<string, number>>();
  for (const credit of credits) for (const { name, key } of peopleIn(credit)) {
    const names = spellings.get(key) ?? new Map<string, number>();
    names.set(name, (names.get(name) ?? 0) + 1);
    spellings.set(key, names);
  }
  const accents = (name: string) => name.normalize("NFD").match(ACCENTS)?.length ?? 0;
  return [...spellings.values()]
    .map((names) => [...names].sort((a, b) => accents(b[0]) - accents(a[0]) || b[1] - a[1])[0][0])
    .sort((a, b) => a.localeCompare(b));
}

/** Whether a film's director credit includes the chosen person, however it is spelled. */
export function creditIncludes(credit: string, chosen: string) {
  const wanted = new Set(peopleIn(chosen).map((person) => person.key));
  return peopleIn(credit).some((person) => wanted.has(person.key));
}
