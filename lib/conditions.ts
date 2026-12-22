// The state of a copy. `condition` stays "new" or "used" (what the account
// database and the value estimates know); `grade` is the finer answer.
import type { DiscItem, ItemCondition, ItemGrade } from "./shelf-types";

export type ConditionId = ItemCondition | ItemGrade;
export const CONDITIONS: { id: ConditionId; label: string; condition: ItemCondition; hidden?: boolean }[] = [
  { id: "sealed", label: "Sealed", condition: "new" },
  { id: "new", label: "New", condition: "new" },
  { id: "like-new", label: "Like new", condition: "used" },
  { id: "good", label: "Good", condition: "used" },
  { id: "fair", label: "Fair", condition: "used" },
  { id: "poor", label: "Poor", condition: "used" },
  { id: "ex-rental", label: "Ex-rental", condition: "used" },
  // Saved before 12.37, or "used" in a spreadsheet: offered only when set.
  { id: "used", label: "Second-hand", condition: "used", hidden: true },
];
const byId = new Map(CONDITIONS.map((entry) => [entry.id as string, entry]));

/** A stored grade, if it is one and agrees with the new/used value. */
export function gradeFrom(value: unknown, condition: unknown): ItemGrade | undefined {
  if (typeof value !== "string" || value === "new" || value === "used") return undefined;
  const entry = byId.get(value);
  return entry && entry.condition === condition ? entry.id as ItemGrade : undefined;
}

export function splitCondition(id: string | undefined): { condition?: ItemCondition; grade?: ItemGrade } {
  const entry = id ? byId.get(id) : undefined;
  return entry ? { condition: entry.condition, grade: gradeFrom(entry.id, entry.condition) } : {};
}

export function conditionId(item: Pick<DiscItem, "condition" | "grade">): ConditionId | "" {
  return gradeFrom(item.grade, item.condition) ?? item.condition ?? "";
}

export function conditionLabel(item: Pick<DiscItem, "condition" | "grade">): string {
  return byId.get(conditionId(item))?.label ?? "";
}

/** A condition written in a spreadsheet. */
export function conditionFrom(text: string): ConditionId | undefined {
  const value = text.trim().toLowerCase();
  if (/ex[- ]?rental|rental/.test(value)) return "ex-rental";
  if (/like[- ]new|near[- ]mint/.test(value)) return "like-new";
  if (/^(factory )?sealed|new.*sealed/.test(value)) return "sealed";
  if (/^(brand )?new|^mint/.test(value)) return "new";
  if (/good/.test(value)) return "good";
  if (/fair|acceptable/.test(value)) return "fair";
  if (/poor|damaged/.test(value)) return "poor";
  if (/used|second|pre-?owned/.test(value)) return "used";
  return undefined;
}
