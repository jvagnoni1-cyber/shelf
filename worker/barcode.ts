/** /api/barcode?code= : the product name behind a disc's barcode, from
 * UPCitemdb's free lookup (100 a day for each address, no key). Answers,
 * found or not, are cached at the edge so a barcode is asked about once a
 * month at most. The app matches the name to a film itself (barcode-match.ts).
 *
 * Reply: { code, found: true, name, brand, category } or { code, found: false }
 * (status 200 both); 400 for a bad barcode; 503 when the lookup is busy, so the
 * app knows to offer the film search instead. */
import { normaliseBarcode } from "../lib/barcode-match";

const MONTH = 30 * 24 * 3600;
const LOOKUP = "https://api.upcitemdb.com/prod/trial/lookup?upc=";

export type BarcodeReply = { code: string; found: true; name: string; brand: string; category: string } | { code: string; found: false };
type UpcItem = { title?: string; brand?: string; category?: string; ean?: string; upc?: string };

const json = (body: unknown, status: number, maxAge: number) => new Response(JSON.stringify(body), {
  status,
  headers: { "content-type": "application/json; charset=utf-8", "cache-control": maxAge ? `public, max-age=${maxAge}` : "no-store" },
});

/** The item that is most likely the disc: films and video over anything else. */
export function pickItem(items: UpcItem[]): UpcItem | undefined {
  const usable = items.filter((item) => item.title?.trim());
  const score = (item: UpcItem) => (/dvd|video|movie|film|blu/i.test(item.category ?? "") ? 2 : 0) + (/dvd|blu-?ray|4k|uhd/i.test(item.title ?? "") ? 1 : 0);
  return usable.sort((a, b) => score(b) - score(a))[0];
}

export async function lookupBarcode(code: string, fetcher: typeof fetch = fetch): Promise<BarcodeReply | null> {
  // UPCitemdb knows UPC-A codes by their 12 digits.
  const asked = code.length === 13 && code.startsWith("0") ? code.slice(1) : code;
  const response = await fetcher(`${LOOKUP}${asked}`, { headers: { accept: "application/json" } });
  if (response.status === 404) return { code, found: false };
  if (!response.ok) return null; // 429 when the day's lookups are used up
  const data = await response.json() as { code?: string; items?: UpcItem[] };
  const item = pickItem(data.items ?? []);
  if (!item) return { code, found: false };
  return { code, found: true, name: item.title!.trim().slice(0, 300), brand: (item.brand ?? "").trim().slice(0, 120), category: (item.category ?? "").slice(0, 200) };
}

type Cache = { match(key: Request): Promise<Response | undefined>; put(key: Request, value: Response): Promise<void> };
const edgeCache = (): Cache | undefined => (globalThis as { caches?: { default?: Cache } }).caches?.default;

export async function handleBarcode(request: Request, waitUntil: (promise: Promise<unknown>) => void) {
  const code = normaliseBarcode(new URL(request.url).searchParams.get("code") ?? "");
  if (!code) return json({ error: "Not a barcode" }, 400, 0);
  const key = new Request(`https://shelf-cache.internal/barcode/${code}`);
  const cache = edgeCache();
  const cached = await cache?.match(key).catch(() => undefined);
  if (cached) return cached;
  let reply: BarcodeReply | null = null;
  try {
    reply = await lookupBarcode(code);
  } catch (error) {
    console.warn("barcode lookup failed", error);
  }
  if (!reply) return json({ code, busy: true }, 503, 0);
  // A miss is kept for a week only, in case the database adds it.
  const response = json(reply, 200, reply.found ? MONTH : 7 * 24 * 3600);
  if (cache) waitUntil(cache.put(key, response.clone()).catch(() => undefined));
  return response;
}
