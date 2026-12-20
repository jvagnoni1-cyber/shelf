// Collection value: what the owned editions are worth, Discogs-style, from
// the owner's own numbers. Each edition's worth comes from, in order:
//   1. the value the owner entered ("Worth now"),
//   2. the price they paid,
//   3. the average worth of their other editions in the same format,
//   4. the average worth of all their editions.
// Market prices (from a price source) can later slot in before step 2.
import type { DiscItem } from "./shelf-types";

export type ValueSource = "yours" | "paid" | "format" | "average" | "none";
export type ValuedItem = { item: DiscItem; worth: number; source: ValueSource };
export type FormatValue = { format: string; count: number; paid: number; worth: number };
export type CollectionValue = {
  count: number;
  totalWorth: number;
  totalPaid: number;
  pricedCount: number;
  averagePaid: number;
  averageWorth: number;
  // Gain or loss on editions with both a price paid and a value entered.
  change: number;
  changeCount: number;
  sources: Record<ValueSource, number>;
  byFormat: FormatValue[];
  items: ValuedItem[]; // most valuable first
};

const positive = (value: number | undefined): value is number => typeof value === "number" && Number.isFinite(value) && value > 0;
const known = (item: DiscItem) => (positive(item.value) ? item.value : positive(item.price) ? item.price : undefined);
const mean = (values: number[]) => (values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : 0);

export function valueCollection(all: DiscItem[]): CollectionValue {
  const owned = all.filter((item) => item.status === "owned");
  const knownByFormat = new Map<string, number[]>();
  const knownAll: number[] = [];
  for (const item of owned) {
    const worth = known(item);
    if (worth === undefined) continue;
    knownAll.push(worth);
    knownByFormat.set(item.format, [...(knownByFormat.get(item.format) ?? []), worth]);
  }
  const overall = mean(knownAll);
  const sources: Record<ValueSource, number> = { yours: 0, paid: 0, format: 0, average: 0, none: 0 };
  const formats = new Map<string, FormatValue>();
  let change = 0;
  let changeCount = 0;

  const items: ValuedItem[] = owned.map((item) => {
    let worth: number;
    let source: ValueSource;
    if (positive(item.value)) { worth = item.value; source = "yours"; }
    else if (positive(item.price)) { worth = item.price; source = "paid"; }
    else if (knownByFormat.has(item.format)) { worth = mean(knownByFormat.get(item.format)!); source = "format"; }
    else if (overall) { worth = overall; source = "average"; }
    else { worth = 0; source = "none"; }
    sources[source] += 1;
    if (positive(item.value) && positive(item.price)) { change += item.value - item.price; changeCount += 1; }
    const entry = formats.get(item.format) ?? { format: item.format || "Other", count: 0, paid: 0, worth: 0 };
    entry.count += 1;
    entry.paid += positive(item.price) ? item.price : 0;
    entry.worth += worth;
    formats.set(item.format, entry);
    return { item, worth, source };
  });

  const priced = owned.filter((item) => positive(item.price));
  const totalPaid = priced.reduce((sum, item) => sum + (item.price ?? 0), 0);
  const totalWorth = items.reduce((sum, entry) => sum + entry.worth, 0);
  return {
    count: owned.length,
    totalWorth,
    totalPaid,
    pricedCount: priced.length,
    averagePaid: priced.length ? totalPaid / priced.length : 0,
    averageWorth: owned.length ? totalWorth / owned.length : 0,
    change,
    changeCount,
    sources,
    byFormat: [...formats.values()].sort((a, b) => b.worth - a.worth),
    items: items.sort((a, b) => b.worth - a.worth || a.item.title.localeCompare(b.item.title)),
  };
}
