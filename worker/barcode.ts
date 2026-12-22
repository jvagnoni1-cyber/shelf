/** /api/barcode?code= : the product name behind a disc's barcode.
 *
 * 1. eBay Australia (Browse API, search by GTIN), when the Worker has the
 *    secrets EBAY_CLIENT_ID and EBAY_CLIENT_SECRET (a free eBay developer
 *    keyset). Nearly every Australian release has been listed there with its
 *    barcode; item specifics (title, format, year, studio) are used when
 *    sellers gave them, otherwise the listing titles are voted on.
 * 2. UPCitemdb's free lookup (100 a day for each address, no key), mostly
 *    US and UK products.
 *
 * Answers, found or not, are cached at the edge so a barcode is asked about
 * once a month at most. The app matches the name to a film itself
 * (barcode-match.ts).
 *
 * Reply: { code, found: true, name, brand, category } or { code, found: false }
 * (status 200 both); 400 for a bad barcode; 503 when the lookup is busy, so the
 * app knows to offer the film search instead. */
import { nameFromListings, normaliseBarcode } from "../lib/barcode-match";

export type BarcodeEnv = { EBAY_CLIENT_ID?: string; EBAY_CLIENT_SECRET?: string };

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
  const score = (item: UpcItem) => (/dvd|video|movie|film|blu/i.test(item.category ?? "") ? 2 : 0) + (/dvd|blu-?ray|4k|uhd|vhs/i.test(item.title ?? "") ? 1 : 0);
  return usable.sort((a, b) => score(b) - score(a))[0];
}

// ---------------------------------------------------------------- eBay

type EbayAspect = { localizedAspectName?: string; aspectValueDistributions?: { localizedAspectValue?: string; matchCount?: number }[] };
type EbaySearch = { itemSummaries?: { title?: string; categories?: { categoryName?: string }[] }[]; refinement?: { aspectDistributions?: EbayAspect[] } };

let ebayToken: { value: string; until: number } | null = null;

async function ebayAccess(env: BarcodeEnv, fetcher: typeof fetch): Promise<string | null> {
  if (ebayToken && ebayToken.until > Date.now() + 60_000) return ebayToken.value;
  const response = await fetcher("https://api.ebay.com/identity/v1/oauth2/token", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded", authorization: `Basic ${btoa(`${env.EBAY_CLIENT_ID}:${env.EBAY_CLIENT_SECRET}`)}` },
    body: "grant_type=client_credentials&scope=https%3A%2F%2Fapi.ebay.com%2Foauth%2Fapi_scope",
  });
  if (!response.ok) {
    console.warn("eBay token refused", response.status);
    return null;
  }
  const data = await response.json() as { access_token?: string; expires_in?: number };
  if (!data.access_token) return null;
  ebayToken = { value: data.access_token, until: Date.now() + (data.expires_in ?? 7200) * 1000 };
  return ebayToken.value;
}

/** The most common value sellers gave for an item specific. */
function aspect(aspects: EbayAspect[], ...names: string[]) {
  const found = aspects.find((entry) => names.some((name) => entry.localizedAspectName?.toLowerCase() === name));
  const values = [...(found?.aspectValueDistributions ?? [])].filter((value) => value.localizedAspectValue && !/^(unbranded|does not apply|n\/?a|other|unknown)$/i.test(value.localizedAspectValue));
  return values.sort((a, b) => (b.matchCount ?? 0) - (a.matchCount ?? 0))[0]?.localizedAspectValue;
}

export function fromEbay(code: string, data: EbaySearch): BarcodeReply {
  const items = (data.itemSummaries ?? []).filter((item) => item.title);
  // Discs only: a barcode shared with a soundtrack CD or a book is ignored.
  const discs = items.filter((item) => !item.categories?.length || item.categories.some((category) => /dvd|blu|vhs|video|movie|film|tv/i.test(category.categoryName ?? "")));
  const pool = discs.length ? discs : items;
  if (!pool.length) return { code, found: false };
  const aspects = data.refinement?.aspectDistributions ?? [];
  const named = nameFromListings(pool.map((item) => item.title!), {
    title: aspect(aspects, "movie/tv title", "film title", "movie title"),
    format: aspect(aspects, "format"),
    year: aspect(aspects, "release year", "year"),
    label: aspect(aspects, "studio", "brand", "label"),
  });
  return named ? { code, found: true, name: named.name, brand: named.brand, category: "eBay" } : { code, found: false };
}

export async function lookupEbay(code: string, env: BarcodeEnv, fetcher: typeof fetch = fetch): Promise<BarcodeReply | null> {
  const token = await ebayAccess(env, fetcher);
  if (!token) return null;
  const url = `https://api.ebay.com/buy/browse/v1/item_summary/search?gtin=${code}&limit=25&fieldgroups=MATCHING_ITEMS,ASPECT_REFINEMENTS`;
  const response = await fetcher(url, { headers: { authorization: `Bearer ${token}`, "x-ebay-c-marketplace-id": "EBAY_AU", accept: "application/json" } });
  if (response.status === 401) ebayToken = null;
  if (!response.ok) return null;
  return fromEbay(code, await response.json() as EbaySearch);
}

// ---------------------------------------------------------------- UPCitemdb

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

/** eBay first when it is set up, then UPCitemdb. null: neither could be asked. */
export async function findBarcode(code: string, env: BarcodeEnv, fetcher: typeof fetch = fetch): Promise<BarcodeReply | null> {
  let ebay: BarcodeReply | null = null;
  if (env.EBAY_CLIENT_ID && env.EBAY_CLIENT_SECRET) {
    try { ebay = await lookupEbay(code, env, fetcher); } catch (error) { console.warn("eBay lookup failed", error); }
    if (ebay?.found) return ebay;
  }
  let upc: BarcodeReply | null = null;
  try { upc = await lookupBarcode(code, fetcher); } catch (error) { console.warn("UPCitemdb lookup failed", error); }
  // Not found anywhere is an answer; one source busy and the other unsure is not.
  return upc?.found ? upc : ebay ?? upc;
}

export async function handleBarcode(request: Request, env: BarcodeEnv | undefined, waitUntil: (promise: Promise<unknown>) => void) {
  const code = normaliseBarcode(new URL(request.url).searchParams.get("code") ?? "");
  if (!code) return json({ error: "Not a barcode" }, 400, 0);
  const key = new Request(`https://shelf-cache.internal/barcode/v2/${code}`);
  const cache = edgeCache();
  const cached = await cache?.match(key).catch(() => undefined);
  if (cached) return cached;
  const reply = await findBarcode(code, env ?? {});
  if (!reply) return json({ code, busy: true }, 503, 0);
  // A miss is kept for a week only, in case the database adds it.
  const response = json(reply, 200, reply.found ? MONTH : 7 * 24 * 3600);
  if (cache) waitUntil(cache.put(key, response.clone()).catch(() => undefined));
  return response;
}
