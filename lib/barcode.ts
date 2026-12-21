"use client";
// Barcode lookups for the scanner: this device's memory first, then barcodes
// other Shelf users have confirmed (Supabase), then the product database
// behind /api/barcode. What the person finally saves is remembered here and,
// when signed in, shared, so the next scan of that case is instant.
import { editionFromProduct, normaliseBarcode, type ScannedEdition } from "./barcode-match";
import { cloud, cloudConfigured } from "./cloud-client";

// New key (12.28): barcode → the edition the person saved for it.
const MEMORY_KEY = "disc-archive:barcodes:v1";
const MEMORY_LIMIT = 2000;

export type BarcodeSource = "yours" | "shared" | "database";
export type BarcodeResult =
  | { code: string; status: "found"; source: BarcodeSource; edition: ScannedEdition; productName?: string }
  | { code: string; status: "unknown" } // nobody knows it yet
  | { code: string; status: "busy" }; // the database could not be asked just now

function readMemory(): Record<string, ScannedEdition> {
  try {
    const parsed = JSON.parse(localStorage.getItem(MEMORY_KEY) ?? "{}");
    return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : {};
  } catch {
    return {};
  }
}

function cleanEdition(value: Partial<ScannedEdition> | null | undefined): ScannedEdition | null {
  if (!value || typeof value.title !== "string" || !value.title.trim()) return null;
  return {
    title: value.title.trim().slice(0, 300),
    year: typeof value.year === "number" && value.year > 1800 && value.year < 2200 ? value.year : undefined,
    format: typeof value.format === "string" ? value.format.slice(0, 80) : "",
    packaging: typeof value.packaging === "string" ? value.packaging.slice(0, 80) : "",
    edition: typeof value.edition === "string" ? value.edition.slice(0, 300) : "",
    label: typeof value.label === "string" ? value.label.slice(0, 120) : "",
  };
}

async function fromShared(code: string): Promise<ScannedEdition | null> {
  if (!cloudConfigured) return null;
  try {
    const client = await cloud();
    const { data, error } = await client.from("barcodes").select("title, year, format, packaging, edition, label").eq("code", code).maybeSingle();
    // A missing table (the SQL not run yet) is the same as not knowing.
    if (error || !data) return null;
    return cleanEdition(data as Partial<ScannedEdition>);
  } catch {
    return null;
  }
}

async function fromDatabase(code: string): Promise<{ edition: ScannedEdition; name: string } | "unknown" | "busy"> {
  try {
    const response = await fetch(`/api/barcode?code=${code}`, { headers: { accept: "application/json" } });
    if (!response.ok) return "busy";
    const reply = await response.json() as { found?: boolean; name?: string; brand?: string };
    if (!reply.found || !reply.name) return "unknown";
    return { edition: editionFromProduct(reply.name, reply.brand), name: reply.name };
  } catch {
    return "busy";
  }
}

export async function lookUp(raw: string): Promise<BarcodeResult | null> {
  const code = normaliseBarcode(raw);
  if (!code) return null;
  const own = cleanEdition(readMemory()[code]);
  if (own) return { code, status: "found", source: "yours", edition: own };
  const shared = await fromShared(code);
  if (shared) return { code, status: "found", source: "shared", edition: shared };
  const found = await fromDatabase(code);
  if (found === "unknown" || found === "busy") return { code, status: found };
  return { code, status: "found", source: "database", edition: found.edition, productName: found.name };
}

/** Barcodes from an imported spreadsheet: this device only (they were not
 * confirmed one by one, so they are not shared). */
export function rememberBarcodesLocally(entries: { code: string; edition: ScannedEdition }[]) {
  if (!entries.length) return;
  try {
    const memory = readMemory();
    for (const { code, edition } of entries) {
      const clean = cleanEdition(edition);
      if (clean) { delete memory[code]; memory[code] = clean; }
    }
    const keys = Object.keys(memory);
    for (const old of keys.slice(0, Math.max(0, keys.length - MEMORY_LIMIT))) delete memory[old];
    localStorage.setItem(MEMORY_KEY, JSON.stringify(memory));
  } catch {
    // Storage full: the import still worked.
  }
}

/** Called when the person saves an edition they scanned. */
export async function rememberBarcode(code: string, edition: ScannedEdition, share: boolean) {
  const clean = cleanEdition(edition);
  if (!clean) return;
  try {
    const memory = readMemory();
    delete memory[code];
    memory[code] = clean;
    const keys = Object.keys(memory);
    for (const old of keys.slice(0, Math.max(0, keys.length - MEMORY_LIMIT))) delete memory[old];
    localStorage.setItem(MEMORY_KEY, JSON.stringify(memory));
  } catch {
    // Storage full: the scan still worked, it just is not remembered.
  }
  if (!share || !cloudConfigured) return;
  try {
    const client = await cloud();
    // The first confirmed answer is kept; later ones are ignored.
    await client.from("barcodes").upsert({ code, ...clean, year: clean.year ?? null }, { onConflict: "code", ignoreDuplicates: true });
  } catch {
    // Sharing is a bonus; failing to share changes nothing for the person.
  }
}
