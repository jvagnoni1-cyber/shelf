// Stars rate the copy you own (picture, extras, packaging, condition), not
// the film. They live in the same ratings map as before (same localStorage
// key, same synced `ratings` column) under "e:<edition id>". Keys without the
// prefix are film ratings from before 12.35: each one is copied onto the
// editions of that film you own, then dropped.

export const EDITION_PREFIX = "e:";

export function editionKey(id: string) {
  return `${EDITION_PREFIX}${id}`;
}

export function isEditionKey(key: string) {
  return key.startsWith(EDITION_PREFIX);
}

type RatedItem = { id: string; title: string; year?: number; status: string };

/**
 * Moves old film ratings onto owned editions. Returns the same object when
 * there is nothing to move, so it is safe to call on every change.
 * A film rating with no owned edition is kept (it may be owned later, or on
 * another device) but never shown or averaged.
 */
export function migrateRatings(ratings: Record<string, number>, items: RatedItem[], keyOf: (title: string, year?: number) => string): Record<string, number> {
  const legacy = Object.keys(ratings).filter((key) => !isEditionKey(key));
  if (!legacy.length) return ratings;
  const wanted = new Set(legacy);
  const owned = new Map<string, string[]>();
  for (const item of items) {
    if (item.status !== "owned") continue;
    const key = keyOf(item.title, item.year);
    if (!wanted.has(key)) continue;
    owned.set(key, [...(owned.get(key) ?? []), item.id]);
  }
  if (!owned.size) return ratings;
  const next = { ...ratings };
  for (const [key, ids] of owned) {
    for (const id of ids) if (!(editionKey(id) in next)) next[editionKey(id)] = ratings[key];
    delete next[key];
  }
  return next;
}

/** Edition stars for editions that still exist and are owned. */
export function editionStars(ratings: Record<string, number>, ownedIds: Iterable<string>): number[] {
  const values: number[] = [];
  for (const id of ownedIds) {
    const value = ratings[editionKey(id)];
    if (typeof value === "number") values.push(value);
  }
  return values;
}

export function averageOf(values: number[]) {
  return values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : 0;
}
