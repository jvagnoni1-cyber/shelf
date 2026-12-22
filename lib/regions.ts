// Discs carry different region codes by format: DVDs use numbers, Blu-rays
// letters. Codes that will not play on a standard Australian player warn.

const FREE = { value: "Free", label: "Region free" };
const DVD = ["4", "1", "2", "3", "5", "6"].map((value) => ({ value, label: `Region ${value}${value === "4" ? " (Australia)" : ""}` }));
const BLURAY = ["B", "A", "C"].map((value) => ({ value, label: `Region ${value}${value === "B" ? " (Australia)" : ""}` }));

/** Choices for a format. A value saved earlier stays listed, so it is never lost. */
export function regionOptions(format: string, current = "") {
  const options = format === "DVD" ? [...DVD, FREE] : format === "Box Set" ? [...BLURAY, ...DVD, FREE] : [...BLURAY, FREE];
  return current && !options.some((option) => option.value === current) ? [...options, { value: current, label: /^[\dA-C]$/.test(current) ? `Region ${current}` : current }] : options;
}

/** True when a known single region code won't play on a standard Australian player. */
export function needsMultiRegion(region: string) {
  return /^[AC12356]$/.test(region);
}
