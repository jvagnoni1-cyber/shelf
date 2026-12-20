// Shared record types for the shelf. Kept out of app/page.tsx so detail
// pages in components/ can use them without importing the page.
export type ShelfStatus = "owned" | "wanted";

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
  date: string;
  notes: string;
  artworkUrl: string;
  label: string;
  pressingYear: string;
  country: string;
  discCount: string;
  extras: string;
  addedAt: number;
};
