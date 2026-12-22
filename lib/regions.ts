// Region codes differ by format: DVDs use numbers, Blu-rays letters, and
// tapes a TV system. Codes that won't play on standard Australian gear warn.

const FREE = { value: "Free", label: "Region free" };
const DVD = ["4", "1", "2", "3", "5", "6"].map((value) => ({ value, label: `Region ${value}${value === "4" ? " (Australia)" : ""}` }));
const BLURAY = ["B", "A", "C"].map((value) => ({ value, label: `Region ${value}${value === "B" ? " (Australia)" : ""}` }));
const TAPE = [{ value: "PAL", label: "PAL (Australia)" }, { value: "NTSC", label: "NTSC" }, { value: "SECAM", label: "SECAM" }];

/** Choices for a format. A value saved earlier stays listed, so it is never lost. */
export function regionOptions(format: string, current = "") {
  const options = format === "VHS" ? TAPE : format === "DVD" ? [...DVD, FREE] : format === "Box Set" ? [...BLURAY, ...DVD, FREE] : [...BLURAY, FREE];
  return current && !options.some((option) => option.value === current) ? [...options, { value: current, label: regionLabel(current) }] : options;
}

export function regionLabel(region: string) {
  return /^(PAL|NTSC|SECAM)$/.test(region) ? region : `Region ${region}`;
}

/** What to know before playing it in Australia, or "" when it should just play. */
export function regionWarning(region: string) {
  if (/^[AC12356]$/.test(region)) return `Region ${region} discs may need a multi-region player in Australia.`;
  if (/^(NTSC|SECAM)$/.test(region)) return `${region} tapes may need a multi-system VCR in Australia.`;
  return "";
}
