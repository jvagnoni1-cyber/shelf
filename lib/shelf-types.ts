// Shared record types for the shelf. Kept out of app/page.tsx so detail
// pages in components/ can use them without importing the page.
import type { CopyDetails } from "./copy-details";

export type ShelfStatus = "owned" | "wanted";
export type ItemCondition = "new" | "used";
export type ItemGrade = "sealed" | "like-new" | "good" | "fair" | "poor" | "ex-rental";

export type DiscItem = {
  id: string;
  status: ShelfStatus;
  title: string;
  year?: number;
  director: string;
  genre: string;
  format: string;
  packaging: string;
  edition: string;
  region: string;
  price?: number;
  // What the owner says the edition is worth now (AUD). Optional.
  value?: number;
  // New (sealed / bought new) or second-hand. Optional.
  condition?: ItemCondition;
  // The finer state behind it (lib/conditions.ts). Optional.
  grade?: ItemGrade;
  // Where it was bought: "eBay", "Amazon", "iMusic", a shop, "Gift"...
  source?: string;
  date: string;
  notes: string;
  artworkUrl: string;
  // A bundled poster chosen for this edition's cover (option of the film's
  // poster set). An uploaded artworkUrl still wins.
  cover?: string;
  label: string;
  pressingYear: string;
  country: string;
  discCount: string;
  extras: string;
  addedAt: number;
  // Its story, photos, place and loan (lib/copy-details.ts). Private.
  copy?: CopyDetails;
};

/** "2 discs", "1 tape". */
export function countLabel({ format, discCount }: Pick<DiscItem, "format" | "discCount">) {
  return `${discCount} ${format === "VHS" ? "tape" : "disc"}${discCount === "1" ? "" : "s"}`;
}
