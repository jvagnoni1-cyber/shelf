// The insurance list (12.48): what is owned, with the owner's own figures.
// The app's estimates (lib/collection-value.ts) are never used: an insurer
// needs numbers someone can stand behind.
import type { DiscItem } from "./shelf-types";

export type InsuredItem = { item: DiscItem; amount?: number; basis?: "worth" | "paid" };
export type InsuranceList = { rows: InsuredItem[]; total: number; valued: number; missing: number };
const positive = (value: number | undefined): value is number => typeof value === "number" && Number.isFinite(value) && value > 0;

export function insuranceList(items: DiscItem[], order: "title" | "value" = "title"): InsuranceList {
  const rows = items.filter((item) => item.status === "owned").map((item): InsuredItem =>
    positive(item.value) ? { item, amount: item.value, basis: "worth" } : positive(item.price) ? { item, amount: item.price, basis: "paid" } : { item });
  const title = (row: InsuredItem) => row.item.title.replace(/^(the|a|an) /i, "");
  rows.sort((a, b) => (order === "value" ? (b.amount ?? -1) - (a.amount ?? -1) : 0) || title(a).localeCompare(title(b)) || (a.item.year ?? 0) - (b.item.year ?? 0));
  const valued = rows.filter((row) => row.amount !== undefined);
  // In cents, so a long list doesn't drift.
  return { rows, total: valued.reduce((sum, row) => sum + Math.round((row.amount ?? 0) * 100), 0) / 100, valued: valued.length, missing: rows.length - valued.length };
}
