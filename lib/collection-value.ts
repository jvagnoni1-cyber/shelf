// Collection value, Discogs-style, from the owner's own numbers. Each owned
// edition gets a worth (a single best guess) and a range (low to high).
//
// Worth, in order of preference:
//   1. the value the owner entered ("Worth now"),
//   2. the price they paid,
//   3. the average worth of their editions in the same format and condition,
//      then the same format, then the whole collection.
// Range: the lower and higher of "Worth now" and the price paid when both are
// known; one known number is used for both ends; an estimated edition takes
// the middle half (25th to 75th percentile) of its comparison group.
//
// Later, prices paid by many users (by edition and condition) or market
// prices can become another step before 2.
import type { DiscItem, ItemCondition } from "./shelf-types";

export type ValueSource = "yours" | "paid" | "similar" | "format" | "average" | "none";
export type ValuedItem = { item: DiscItem; worth: number; low: number; high: number; source: ValueSource };
export type FormatValue = { format: string; count: number; paid: number; worth: number };
export type StoreValue = { store: string; count: number; priced: number; paid: number; averagePaid: number };
export type ConditionValue = { condition: ItemCondition | "unknown"; count: number; priced: number; averagePaid: number };
export type CollectionValue = {
  count: number;
  totalWorth: number;
  totalLow: number;
  totalHigh: number;
  totalPaid: number;
  pricedCount: number;
  averagePaid: number;
  averageWorth: number;
  // Gain or loss on editions with both a price paid and a value entered.
  change: number;
  changeCount: number;
  sources: Record<ValueSource, number>;
  byFormat: FormatValue[];
  byStore: StoreValue[];
  byCondition: ConditionValue[];
  items: ValuedItem[]; // most valuable first
};

const positive = (value: number | undefined): value is number => typeof value === "number" && Number.isFinite(value) && value > 0;
const known = (item: DiscItem) => (positive(item.value) ? item.value : positive(item.price) ? item.price : undefined);
const mean = (values: number[]) => (values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : 0);

// Linear-interpolated percentile of a non-empty list.
export function percentile(values: number[], fraction: number) {
  const sorted = [...values].sort((a, b) => a - b);
  const position = (sorted.length - 1) * fraction;
  const lower = Math.floor(position);
  const upper = Math.ceil(position);
  return sorted[lower] + (sorted[upper] - sorted[lower]) * (position - lower);
}

export function storeName(source = "") {
  const trimmed = source.trim();
  return trimmed || "Not recorded";
}

export function valueCollection(all: DiscItem[]): CollectionValue {
  const owned = all.filter((item) => item.status === "owned");
  const groups = new Map<string, number[]>();
  const add = (key: string, value: number) => groups.set(key, [...(groups.get(key) ?? []), value]);
  for (const item of owned) {
    const worth = known(item);
    if (worth === undefined) continue;
    add("all", worth);
    add(`f:${item.format}`, worth);
    if (item.condition) add(`fc:${item.format}:${item.condition}`, worth);
  }

  const sources: Record<ValueSource, number> = { yours: 0, paid: 0, similar: 0, format: 0, average: 0, none: 0 };
  const formats = new Map<string, FormatValue>();
  let change = 0;
  let changeCount = 0;

  const items: ValuedItem[] = owned.map((item) => {
    let entry: Omit<ValuedItem, "item">;
    if (positive(item.value) || positive(item.price)) {
      const numbers = [item.value, item.price].filter(positive);
      entry = { worth: numbers[0], low: Math.min(...numbers), high: Math.max(...numbers), source: positive(item.value) ? "yours" : "paid" };
    } else {
      const similar = item.condition ? groups.get(`fc:${item.format}:${item.condition}`) : undefined;
      const [group, source]: [number[] | undefined, ValueSource] = similar ? [similar, "similar"] : groups.has(`f:${item.format}`) ? [groups.get(`f:${item.format}`), "format"] : groups.has("all") ? [groups.get("all"), "average"] : [undefined, "none"];
      entry = group ? { worth: mean(group), low: percentile(group, 0.25), high: percentile(group, 0.75), source } : { worth: 0, low: 0, high: 0, source };
    }
    sources[entry.source] += 1;
    if (positive(item.value) && positive(item.price)) { change += item.value - item.price; changeCount += 1; }
    const row = formats.get(item.format) ?? { format: item.format || "Other", count: 0, paid: 0, worth: 0 };
    row.count += 1;
    row.paid += positive(item.price) ? item.price : 0;
    row.worth += entry.worth;
    formats.set(item.format, row);
    return { item, ...entry };
  });

  const stores = new Map<string, StoreValue>();
  for (const item of owned) {
    const store = storeName(item.source);
    const row = stores.get(store) ?? { store, count: 0, priced: 0, paid: 0, averagePaid: 0 };
    row.count += 1;
    if (positive(item.price)) { row.priced += 1; row.paid += item.price; }
    stores.set(store, row);
  }
  for (const row of stores.values()) row.averagePaid = row.priced ? row.paid / row.priced : 0;

  const conditions = (["new", "used", "unknown"] as const).map((condition) => {
    const matching = owned.filter((item) => (item.condition ?? "unknown") === condition);
    const prices = matching.map((item) => item.price).filter(positive);
    return { condition, count: matching.length, priced: prices.length, averagePaid: mean(prices) };
  }).filter((row) => row.count);

  const priced = owned.filter((item) => positive(item.price));
  const totalPaid = priced.reduce((sum, item) => sum + (item.price ?? 0), 0);
  const totalWorth = items.reduce((sum, entry) => sum + entry.worth, 0);
  return {
    count: owned.length,
    totalWorth,
    totalLow: items.reduce((sum, entry) => sum + entry.low, 0),
    totalHigh: items.reduce((sum, entry) => sum + entry.high, 0),
    totalPaid,
    pricedCount: priced.length,
    averagePaid: priced.length ? totalPaid / priced.length : 0,
    averageWorth: owned.length ? totalWorth / owned.length : 0,
    change,
    changeCount,
    sources,
    byFormat: [...formats.values()].sort((a, b) => b.worth - a.worth),
    // Recorded stores first, most used first.
    byStore: [...stores.values()].sort((a, b) => Number(a.store === "Not recorded") - Number(b.store === "Not recorded") || b.count - a.count || a.store.localeCompare(b.store)),
    byCondition: conditions,
    items: items.sort((a, b) => b.worth - a.worth || a.item.title.localeCompare(b.item.title)),
  };
}
