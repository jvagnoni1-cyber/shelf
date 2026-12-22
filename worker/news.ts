import { mergeUpcoming, upcomingFrom, type Upcoming } from "../lib/upcoming";

/** /api/news : physical-media news for the News page, gathered by the Worker
 * so the app never calls other sites itself.
 *
 *  - Headlines: blu-ray.com news (label announcements, 4K restorations, studio
 *    releases), blu-ray.com new releases (out this week) and Eureka's news.
 *  - Sales and pre-orders: the public product lists of Vinegar Syndrome (US)
 *    and Via Vision / Imprint (Australia), read from their Shopify stores.
 *
 *  - Coming soon: release dates read out of the same blu-ray.com news feed.
 *    Its terms allow the RSS feeds and forbid crawling its pages (the release
 *    calendar included), so only the feeds are read.
 *
 * Only headlines, short excerpts, prices and links are kept; every item links
 * back to its source. Results are cached at the edge for 30 minutes. */

export type NewsKind = "announcement" | "release" | "offer" | "news";
export type NewsItem = {
  id: string;
  source: string; // who published it
  title: string;
  url: string;
  date: string; // ISO
  summary: string;
  kind: NewsKind;
  label?: string; // the label or studio it is about, when named
  tags: string[]; // "4K", "Anniversary", "Restoration", "Limited", "Box set"
};
export type SaleProduct = { title: string; price: number; was: number; url: string };
export type Sale = { id: string; store: string; region: string; currency: string; name: string; url: string; count: number; more: boolean; maxOff: number; products: SaleProduct[] };
export type Preorder = { title: string; store: string; region: string; currency: string; price: number; url: string; date: string };
export type NewsPayload = { updated: string; items: NewsItem[]; sales: Sale[]; preorders: Preorder[]; upcoming: Upcoming[]; failed: string[] };

const UA = "Mozilla/5.0 (compatible; ShelfNews/1.0; +https://github.com/jvagnoni1-cyber/shelf)";
const HALF_HOUR = 1800;

// ---- Text helpers ----------------------------------------------------------

const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: "\"", apos: "'", nbsp: " ", hellip: "…", mdash: "—", ndash: "–", rsquo: "’", lsquo: "‘", rdquo: "”", ldquo: "“", eacute: "é", egrave: "è", ouml: "ö", uuml: "ü", auml: "ä", ccedil: "ç", aacute: "á", iacute: "í", oacute: "ó", uacute: "ú", ntilde: "ñ" };

export function decodeEntities(text: string) {
  return text.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (whole, code: string) => {
    if (code[0] === "#") {
      const value = code[1] === "x" || code[1] === "X" ? parseInt(code.slice(2), 16) : parseInt(code.slice(1), 10);
      return Number.isFinite(value) && value > 0 && value < 0x110000 ? String.fromCodePoint(value) : whole;
    }
    return ENTITIES[code.toLowerCase()] ?? whole;
  });
}

/** Plain text from a bit of HTML: tags gone, entities decoded, spaces tidied. */
export function plainText(html: string) {
  const strip = (text: string) => text.replace(/<(script|style)[\s\S]*?<\/\1>/gi, " ").replace(/<br\s*\/?>/gi, " ").replace(/<[^>]+>/g, " ");
  // Some feeds escape their HTML (&lt;i&gt;), so tags are removed again once decoded.
  return strip(decodeEntities(strip(html.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")))).replace(/\s+/g, " ").trim();
}

export function excerpt(text: string, max = 220) {
  if (text.length <= max) return text;
  const cut = text.slice(0, max);
  const end = cut.lastIndexOf(" ");
  return `${cut.slice(0, end > max * 0.6 ? end : max).replace(/[\s,.;:–—-]+$/, "")}…`;
}

function tag(block: string, name: string) {
  const match = block.match(new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)</${name}>`, "i"));
  return match ? match[1].replace(/^\s*<!\[CDATA\[([\s\S]*?)\]\]>\s*$/, "$1").trim() : "";
}

export type FeedEntry = { title: string; url: string; date: string; summary: string };
type FullEntry = FeedEntry & { text: string };

/** Reads RSS 2.0 or Atom without a DOM (Workers have none). */
export function parseFeed(xml: string): FeedEntry[] {
  return parseFull(xml).map(({ title, url, date, summary }) => ({ title, url, date, summary }));
}

/** The same, with the whole text: release dates come at the end of it. */
function parseFull(xml: string): FullEntry[] {
  const blocks = xml.match(/<item[\s>][\s\S]*?<\/item>/gi) ?? xml.match(/<entry[\s>][\s\S]*?<\/entry>/gi) ?? [];
  return blocks.map((block) => {
    const atomLink = block.match(/<link[^>]*href="([^"]+)"/i)?.[1];
    const url = decodeEntities(tag(block, "link") || atomLink || tag(block, "guid"));
    const when = tag(block, "pubDate") || tag(block, "published") || tag(block, "updated") || tag(block, "dc:date");
    const time = Date.parse(when);
    const text = plainText(tag(block, "description") || tag(block, "summary") || tag(block, "content"));
    return {
      title: plainText(tag(block, "title")),
      url,
      date: Number.isFinite(time) ? new Date(time).toISOString() : "",
      summary: excerpt(text),
      text,
    };
  }).filter((entry) => entry.title && /^https:\/\//.test(entry.url));
}

// ---- Classifying headlines --------------------------------------------------

// Labels and studios worth naming on a card; the first one mentioned wins.
const LABELS = ["Criterion", "Arrow", "Kino Lorber", "Imprint", "Umbrella", "88 Films", "Eureka", "Masters of Cinema", "Second Sight", "Vinegar Syndrome", "Shout! Factory", "Scream Factory", "Shout", "Radiance", "Indicator", "Powerhouse", "Severin", "Blue Underground", "Synapse", "Studiocanal", "BFI", "Janus", "Rialto", "Hammer", "Roadshow", "Madman", "Via Vision", "Fun City", "Deaf Crocodile", "Cinema Guild", "Film Movement", "Grasshopper", "Screenbound", "MVD", "Warner", "Universal", "Paramount", "Sony", "Disney", "Lionsgate", "A24", "Neon"];

export function labelOf(text: string) {
  let best: { name: string; at: number } | null = null;
  for (const name of LABELS) {
    const at = text.search(new RegExp(`\\b${name.replace(/[!.]/g, "\\$&")}\\b`, name === "Neon" || name === "Shout" ? "" : "i"));
    if (at !== -1 && (!best || at < best.at)) best = { name: name === "Shout" ? "Shout! Factory" : name === "Masters of Cinema" ? "Eureka" : name, at };
  }
  return best?.name;
}

export function tagsOf(text: string) {
  const tags: string[] = [];
  if (/\b4K\b|\bUHD\b|ultra hd/i.test(text)) tags.push("4K");
  if (/anniversary/i.test(text)) tags.push("Anniversary");
  if (/restor|remaster/i.test(text)) tags.push("Restoration");
  if (/limited edition|collector'?s edition|steelbook/i.test(text)) tags.push("Limited");
  if (/box ?set|(?<!criterion )collection\b|trilogy|volume|vol\. ?\d/i.test(text)) tags.push("Box set");
  return tags;
}

export function kindOf(title: string, summary: string): NewsKind | null {
  // Weekly sales charts and giveaways are not news a collector acts on.
  if (/^blu-ray sales:|giveaway|contest/i.test(title)) return null;
  if (/\b(sales?\b|% ?off\b|discount|deals?\b|offers?\b|save \d|spend [£$€]\d)/i.test(title) || /flash sale|half price/i.test(summary)) return "offer";
  if (/announc|reveal|unveil|line-?up|slate|(january|february|march|april|may|june|july|august|september|october|november|december) releases|coming soon|heading to/i.test(title)) return "announcement";
  if (/blu-ray|4k|dvd|steelbook/i.test(title)) return "release";
  return "news";
}

function idOf(text: string) {
  let hash = 2166136261;
  for (let index = 0; index < text.length; index += 1) { hash ^= text.charCodeAt(index); hash = Math.imul(hash, 16777619); }
  return (hash >>> 0).toString(36);
}

export function newsFrom(entries: FeedEntry[], source: string, fixedKind?: NewsKind): NewsItem[] {
  return entries.flatMap((entry) => {
    const kind = fixedKind ?? kindOf(entry.title, entry.summary);
    if (!kind) return [];
    const text = `${entry.title} ${entry.summary}`;
    return [{ id: idOf(entry.url), source, title: entry.title, url: entry.url, date: entry.date, summary: entry.summary, kind, label: labelOf(text) ?? (source === "Eureka" ? "Eureka" : undefined), tags: tagsOf(text) }];
  });
}

/** New releases list the same film once per edition: keep one card per film,
 * with every format it is out on. */
export function upcomingIn(xml: string, now: number): Upcoming[] {
  const discs = parseFull(xml).flatMap((entry) => upcomingFrom({ ...entry, text: entry.text.replace(/\.*\s*Read full article at Blu-ray\.com.*$/i, ".") }, labelOf));
  return mergeUpcoming([discs], new Date(now).toISOString().slice(0, 10));
}

export function mergeReleases(items: NewsItem[]): NewsItem[] {
  const byFilm = new Map<string, NewsItem>();
  for (const item of items) {
    const film = item.title.replace(/\s*\((?:4K )?Blu-ray\)\s*$/i, "").replace(/\s+4K$/i, "").trim();
    const formats = /4K/i.test(item.title) ? ["4K"] : [];
    const known = byFilm.get(film.toLowerCase());
    if (known) { for (const tagName of formats) if (!known.tags.includes(tagName)) known.tags.unshift(tagName); continue; }
    byFilm.set(film.toLowerCase(), { ...item, title: film, summary: "", tags: [...new Set([...formats, ...item.tags])] });
  }
  return [...byFilm.values()];
}

// ---- Store sales -------------------------------------------------------------

type ShopVariant = { price: string; compare_at_price: string | null; available?: boolean };
type ShopProduct = { title: string; handle: string; published_at?: string; created_at?: string; variants: ShopVariant[] };
type ShopCollection = { title: string; handle: string; products_count?: number };
type Store = { id: string; name: string; host: string; region: string; currency: string; preorder: string };

export const STORES: Store[] = [
  { id: "vinegar", name: "Vinegar Syndrome", host: "vinegarsyndrome.com", region: "US", currency: "USD", preorder: "preorder" },
  { id: "viavision", name: "Via Vision & Imprint", host: "viavision.com.au", region: "AU", currency: "AUD", preorder: "pre-order" },
];

export const isSaleCollection = (title: string) => /\bsale\b|% ?off|clearance|bargain|\bdeals?\b|half price/i.test(title) && !/excluding|not originally/i.test(title);

function discountOf(product: ShopProduct) {
  let best: { price: number; was: number } | null = null;
  for (const variant of product.variants) {
    if (variant.available === false) continue;
    const price = Number(variant.price), was = Number(variant.compare_at_price);
    if (!(price > 0) || !(was > price)) continue;
    if (!best || (was - price) / was > (best.was - best.price) / best.was) best = { price, was };
  }
  return best;
}

const percentOff = (product: ShopProduct) => {
  const discount = discountOf(product);
  return discount ? ((discount.was - discount.price) / discount.was) * 100 : 0;
};
function median(values: number[]) {
  if (!values.length) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
}
/** How far below the "was" price a store usually sells (some list every
 * title under its RRP all year): a sale has to beat this to count. */
export const usualDiscount = (products: ShopProduct[]) => median(products.map(percentOff));

/** A sale is live when its titles are clearly cheaper than the store's usual
 * prices (a leftover "Black Friday" collection at everyday prices is not). */
export function saleFrom(store: Store, collection: ShopCollection, products: ShopProduct[], usual = 0, cap = 250): Sale | null {
  const discounted = products.flatMap((product) => {
    const discount = discountOf(product);
    return discount ? [{ title: product.title, price: discount.price, was: discount.was, url: `https://${store.host}/products/${product.handle}` }] : [];
  });
  if (discounted.length < 3 || discounted.length < products.length * 0.3) return null;
  if (median(products.map(percentOff)) < Math.max(20, usual + 15)) return null;
  const off = (item: SaleProduct) => Math.round(((item.was - item.price) / item.was) * 100);
  discounted.sort((a, b) => off(b) - off(a) || a.title.localeCompare(b.title));
  return {
    id: `${store.id}-${collection.handle}`, store: store.name, region: store.region, currency: store.currency, name: collection.title.trim(),
    url: `https://${store.host}/collections/${collection.handle}`, count: discounted.length, more: products.length >= cap, maxOff: off(discounted[0]), products: discounted.slice(0, 6),
  };
}

export function preordersFrom(store: Store, products: ShopProduct[]): Preorder[] {
  return products.flatMap((product) => {
    const variant = product.variants.find((entry) => entry.available !== false) ?? product.variants[0];
    const price = Number(variant?.price);
    if (!(price > 0)) return [];
    return [{ title: product.title, store: store.name, region: store.region, currency: store.currency, price, url: `https://${store.host}/products/${product.handle}`, date: product.published_at || product.created_at || "" }];
  });
}

// ---- Gathering ---------------------------------------------------------------

type Fetcher = (url: string) => Promise<Response>;

async function getText(fetcher: Fetcher, url: string) {
  const response = await fetcher(url);
  if (!response.ok) throw new Error(`${response.status} ${url}`);
  return response.text();
}
async function getJson<T>(fetcher: Fetcher, url: string): Promise<T> {
  return JSON.parse(await getText(fetcher, url)) as T;
}

async function storeNews(fetcher: Fetcher, store: Store) {
  const base = `https://${store.host}`;
  const { collections } = await getJson<{ collections: ShopCollection[] }>(fetcher, `${base}/collections.json?limit=250`);
  const saleCollections = collections.filter((collection) => isSaleCollection(collection.title) && (collection.products_count ?? 1) > 0).slice(0, 6);
  const usual = await getJson<{ products: ShopProduct[] }>(fetcher, `${base}/products.json?limit=250`).then(({ products }) => usualDiscount(products)).catch(() => 0);
  const [sales, preorders] = await Promise.all([
    Promise.all(saleCollections.map(async (collection) => {
      const { products } = await getJson<{ products: ShopProduct[] }>(fetcher, `${base}/collections/${collection.handle}/products.json?limit=250`);
      return saleFrom(store, collection, products, usual);
    })),
    getJson<{ products: ShopProduct[] }>(fetcher, `${base}/collections/${store.preorder}/products.json?limit=60`).then(({ products }) => preordersFrom(store, products)).catch(() => [] as Preorder[]),
  ]);
  return { sales: sales.filter((sale): sale is Sale => Boolean(sale)), preorders };
}

export async function gatherNews(fetcher: Fetcher, now = Date.now()): Promise<NewsPayload> {
  const failed: string[] = [];
  const attempt = async <T>(name: string, job: () => Promise<T>, fallback: T) => {
    try { return await job(); } catch { failed.push(name); return fallback; }
  };
  let upcoming: Upcoming[] = [];
  const [bluray, releases, eureka, ...stores] = await Promise.all([
    attempt("blu-ray.com", async () => {
      const xml = await getText(fetcher, "https://www.blu-ray.com/rss/newsfeed.xml");
      upcoming = upcomingIn(xml, now);
      return newsFrom(parseFeed(xml), "Blu-ray.com");
    }, [] as NewsItem[]),
    attempt("blu-ray.com releases", async () => mergeReleases(newsFrom(parseFeed(await getText(fetcher, "https://www.blu-ray.com/rss/newreleasesfeed.xml")), "Blu-ray.com", "release")), [] as NewsItem[]),
    attempt("Eureka", async () => newsFrom(parseFeed(await getText(fetcher, "https://eurekavideo.co.uk/feed/")), "Eureka"), [] as NewsItem[]),
    ...STORES.map((store) => attempt(store.name, () => storeNews(fetcher, store), { sales: [] as Sale[], preorders: [] as Preorder[] })),
  ]);
  // Releases out this week stay "release"; the rest is newest first.
  const seen = new Set<string>();
  const items = [...bluray, ...eureka, ...releases.map((item) => ({ ...item, kind: "release" as const, tags: [...new Set(["Out now", ...item.tags])] }))]
    .filter((item) => !seen.has(item.url) && seen.add(item.url))
    .sort((a, b) => (b.date || "").localeCompare(a.date || ""))
    .slice(0, 160);
  const preorders = stores.flatMap((store) => store.preorders).sort((a, b) => (b.date || "").localeCompare(a.date || "")).slice(0, 40);
  const sales = stores.flatMap((store) => store.sales).sort((a, b) => b.maxOff - a.maxOff);
  return { updated: new Date(now).toISOString(), items, sales, preorders, upcoming, failed };
}

export async function handleNews(request: Request, waitUntil: (promise: Promise<unknown>) => void): Promise<Response> {
  const url = new URL(request.url);
  const cacheKey = new Request(`${url.origin}/api/news?v=2`);
  const edge = typeof caches !== "undefined" ? (caches as unknown as { default: Cache }).default : undefined;
  const hit = await edge?.match(cacheKey);
  if (hit) return hit;
  const fetcher: Fetcher = (target) => fetch(target, { headers: { "user-agent": UA, accept: "application/json, application/rss+xml, application/xml, text/xml, */*" }, cf: { cacheTtl: HALF_HOUR, cacheEverything: true } } as RequestInit);
  const payload = await gatherNews(fetcher);
  // The feed holds about three weeks of news, and discs are announced months
  // ahead: earlier finds are kept beside it for as long as the edge keeps them.
  const upcomingKey = new Request(`${url.origin}/api/news/upcoming?v=1`);
  const earlier = await edge?.match(upcomingKey).then((kept) => kept?.json() as Promise<Upcoming[]> | undefined).catch(() => undefined);
  if (Array.isArray(earlier)) payload.upcoming = mergeUpcoming([payload.upcoming, earlier], payload.updated.slice(0, 10));
  if (edge && payload.upcoming.length) waitUntil(edge.put(upcomingKey, new Response(JSON.stringify(payload.upcoming), { headers: { "Content-Type": "application/json", "Cache-Control": "public, max-age=7776000" } })));
  const empty = !payload.items.length && !payload.sales.length;
  const response = Response.json(payload, { headers: { "Cache-Control": empty ? "no-store" : `public, max-age=${HALF_HOUR / 2}` } });
  if (edge && !empty) {
    const stored = new Response(JSON.stringify(payload), { headers: { "Content-Type": "application/json", "Cache-Control": `public, max-age=${HALF_HOUR}` } });
    waitUntil(edge.put(cacheKey, stored));
  }
  return response;
}
