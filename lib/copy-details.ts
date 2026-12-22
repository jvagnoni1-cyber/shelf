// What makes a copy yours (12.47): its story, where it is kept, who has
// borrowed it and photos of it. Always private: only its owner sees it.
import type { DiscItem } from "./shelf-types";

export type Loan = { to: string; on: string; due?: string };
export type CopyDetails = {
  found?: string; // where it was found
  from?: string; // who it came from
  why?: string; // why it is kept
  place?: string; // where it is stored
  lent?: Loan;
  // References into the image store ("idb:…"), or the images themselves
  // where that store is missing. They stay on this device and in backups.
  photos?: string[];
};
export type SyncedCopy = Omit<CopyDetails, "photos">;

export const PHOTOS_MAX = 6;
export const COPY_LIMITS = { found: 300, from: 80, why: 1000, place: 60, to: 80 } as const;
const PHOTO = /^(idb:[a-f0-9]{16}|data:image\/(webp|jpeg|png);base64,[A-Za-z0-9+/=]+)$/;
const DATE = /^\d{4}-\d{2}-\d{2}$/;

/** Cut to length without leaving half an emoji, which the database refuses. */
export function clipText(value: unknown, max: number): string {
  return typeof value === "string" ? value.replace(/\0/g, "").slice(0, max).replace(/[\uD800-\uDBFF]$/, "") : "";
}

/** Copy details from anywhere (saved, a backup, the account), or undefined
 * when there is nothing in them. */
export function cleanCopy(value: unknown): CopyDetails | undefined {
  if (!value || typeof value !== "object") return undefined;
  const raw = value as Record<string, unknown>;
  const copy: CopyDetails = {};
  for (const field of ["found", "from", "why", "place"] as const) {
    const text = clipText(raw[field], COPY_LIMITS[field]).trim();
    if (text) copy[field] = text;
  }
  if (raw.lent && typeof raw.lent === "object") {
    const loan = raw.lent as Record<string, unknown>, to = clipText(loan.to, COPY_LIMITS.to).trim();
    if (to) {
      copy.lent = { to, on: typeof loan.on === "string" && DATE.test(loan.on) ? loan.on : "" };
      if (typeof loan.due === "string" && DATE.test(loan.due)) copy.lent.due = loan.due;
    }
  }
  const photos = Array.isArray(raw.photos) ? raw.photos.filter((photo): photo is string => typeof photo === "string" && PHOTO.test(photo)) : [];
  if (photos.length) copy.photos = [...new Set(photos)].slice(0, PHOTOS_MAX);
  return Object.keys(copy).length ? copy : undefined;
}

/** What goes to the account: everything but the photos; null when empty. */
export function syncedCopy(copy: CopyDetails | undefined): SyncedCopy | null {
  const clean = cleanCopy({ ...copy, photos: undefined });
  return clean ?? null;
}

/** The account's version, with this device's photos kept. */
export function mergeCopy(remote: unknown, local: CopyDetails | undefined): CopyDetails | undefined {
  return cleanCopy({ ...(remote && typeof remote === "object" ? remote : {}), photos: local?.photos });
}

/** A backup's details for a copy already here: fills in what is missing. */
export function fillCopy(here: CopyDetails | undefined, saved: CopyDetails | undefined): CopyDetails | undefined {
  if (!saved) return here;
  if (!here) return saved;
  return here.photos?.length || !saved.photos?.length ? here : { ...here, photos: saved.photos };
}

export const today = (now = new Date()) => `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
export const isOverdue = (loan: Loan, day = today()) => Boolean(loan.due && loan.due < day);
export function dayText(date: string) {
  const [year, month, day] = date.split("-").map(Number);
  return year ? new Date(year, month - 1, day).toLocaleDateString("en-AU", { day: "numeric", month: "short", year: "numeric" }) : "";
}
/** "Since 3 Mar 2026 · due 1 Apr 2026" */
export function loanText(loan: Loan, day = today()) {
  return [loan.on && `Since ${dayText(loan.on)}`, loan.due && `${isOverdue(loan, day) ? "was due" : "due"} ${dayText(loan.due)}`].filter(Boolean).join(" · ");
}

type Copied = Pick<DiscItem, "copy" | "status">;
/** Out on loan, the ones due back first, then the longest gone. */
export function loansOf<T extends Copied>(items: T[]): T[] {
  return items.filter((item) => item.status === "owned" && item.copy?.lent)
    .sort((a, b) => (a.copy?.lent?.due || "9999").localeCompare(b.copy?.lent?.due || "9999") || (a.copy?.lent?.on || "").localeCompare(b.copy?.lent?.on || ""));
}
export function placesOf(items: Copied[]): string[] {
  const places = new Map<string, string>();
  for (const { copy } of items) if (copy?.place && !places.has(copy.place.toLowerCase())) places.set(copy.place.toLowerCase(), copy.place);
  return [...places.values()].sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
}
/** The Collection's "Where" filter: "All", "lent", or "at:<place>". */
export function isWhere(item: Copied, where: string) {
  if (where === "All") return true;
  if (where === "lent") return Boolean(item.copy?.lent);
  return `at:${item.copy?.place?.toLowerCase()}` === where.toLowerCase();
}
