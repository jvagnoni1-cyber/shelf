import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { loadModule } from "../scripts/import-tmdb.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const news = loadModule(path.join(root, "worker", "news.ts"));
const match = loadModule(path.join(root, "lib", "news-match.ts"));
const plain = (value) => JSON.parse(JSON.stringify(value));
const { normaliseTitle } = loadModule(path.join(root, "lib", "film-keys.ts"));

const RSS = `<?xml version="1.0"?><rss><channel><title>Feed</title>
<item><title>Criterion Announces March Releases</title><link>https://www.blu-ray.com/news/?id=1</link><description><![CDATA[The <i>Criterion Collection</i> has announced its March slate &amp; more.]]></description><pubDate>Tue, 15 Dec 2026 10:00:00 -0500</pubDate></item>
<item><title>The Godfather 50th Anniversary Edition 4K Blu-ray</title><link>https://www.blu-ray.com/news/?id=2</link><description>Paramount is preparing a new 4K restoration.</description><pubDate>Mon, 14 Dec 2026 10:00:00 -0500</pubDate></item>
<item><title>Blu-ray Sales: November 29-December 5</title><link>https://www.blu-ray.com/news/?id=3</link><description>Charts.</description><pubDate>Mon, 14 Dec 2026 09:00:00 -0500</pubDate></item>
<item><title>Spend £70 or more and enjoy 10% OFF your order</title><link>https://eurekavideo.co.uk/news/x</link><description>Offer.</description><pubDate>Fri, 27 Nov 2026 10:00:00 +0000</pubDate></item>
<item><title>No link</title><link>javascript:alert(1)</link></item>
</channel></rss>`;

test("feeds are read without a DOM and classified", () => {
  const entries = news.parseFeed(RSS);
  assert.equal(entries.length, 4, "an item without an https link is dropped");
  assert.equal(entries[0].summary, "The Criterion Collection has announced its March slate & more.");
  assert.equal(entries[0].date, "2026-12-15T15:00:00.000Z");
  const items = plain(news.newsFrom(entries, "Blu-ray.com"));
  assert.equal(items.length, 3, "sales charts are left out");
  assert.equal(items[0].kind, "announcement");
  assert.equal(items[0].label, "Criterion");
  assert.deepEqual(items[0].tags, [], "the Criterion Collection is not a box set");
  assert.equal(items[1].kind, "release");
  assert.equal(items[1].label, "Paramount");
  assert.deepEqual(items[1].tags, ["4K", "Anniversary", "Restoration", "Limited"].filter((tag) => tag !== "Limited"));
  assert.equal(items[2].kind, "offer");
});

test("escaped HTML in a feed comes out as plain text", () => {
  assert.equal(news.plainText("Hammer is preparing &lt;i&gt;Ten Seconds to Hell&lt;/i&gt; (1959).&lt;br&gt;&lt;br&gt;&lt;a href=&quot;x&quot;&gt;More&lt;/a&gt;"), "Hammer is preparing Ten Seconds to Hell (1959). More");
});

test("Atom feeds work too", () => {
  const atom = `<feed><entry><title>New pre-orders</title><link href="https://example.com/a"/><updated>2026-12-01T00:00:00Z</updated><summary>Hello</summary></entry></feed>`;
  assert.deepEqual(plain(news.parseFeed(atom)), [{ title: "New pre-orders", url: "https://example.com/a", date: "2026-12-01T00:00:00.000Z", summary: "Hello" }]);
});

test("new releases are one card per film with its formats", () => {
  const entries = ["Spider-Man: Brand New Day 4K (Blu-ray)", "Spider-Man: Brand New Day (Blu-ray)", "Carny (Blu-ray)"].map((title, n) => ({ title, url: `https://x/${n}`, date: "2026-12-15T00:00:00.000Z", summary: "" }));
  const merged = plain(news.mergeReleases(news.newsFrom(entries, "Blu-ray.com", "release")));
  assert.deepEqual(merged.map((item) => [item.title, item.tags]), [["Spider-Man: Brand New Day", ["4K"]], ["Carny", []]]);
});

const store = news.STORES[0];
const product = (title, price, was) => ({ title, handle: title.toLowerCase().replace(/\W+/g, "-"), variants: [{ price: String(price), compare_at_price: was ? String(was) : null, available: true }] });

test("a sale counts only when it beats the store's everyday prices", () => {
  const collection = { title: "Partners Only - 60% Off", handle: "p60" };
  const deep = [product("A", 14.79, 36.98), product("B", 14.79, 36.98), product("C", 12, 30), product("D", 20, 20)];
  const sale = plain(news.saleFrom(store, collection, deep, 0));
  assert.equal(sale.count, 3);
  assert.equal(sale.maxOff, 60);
  assert.equal(sale.products[0].url, "https://vinegarsyndrome.com/products/a");
  // A store that lists everything ~25% under RRP: a "sale" at that level is not one.
  const everyday = [product("E", 29.95, 39.95), product("F", 24.95, 34.95), product("G", 69.95, 89.95)];
  const usual = news.usualDiscount(everyday);
  assert.ok(usual > 20 && usual < 30);
  assert.equal(news.saleFrom(store, { title: "Black Friday Sale", handle: "bf" }, everyday, usual), null);
  assert.equal(news.isSaleCollection("All Products (Excluding Clearance)"), false);
  assert.equal(news.isSaleCollection("Clearance Sale"), true);
});

test("headlines are matched to the person's own films", () => {
  assert.deepEqual(plain(match.filmOfHeadline("The Godfather 50th Anniversary Edition 4K Blu-ray")), { title: normaliseTitle("The Godfather") });
  assert.deepEqual(plain(match.filmOfHeadline("Crime Wave (1985) Blu-ray")), { title: normaliseTitle("Crime Wave"), year: 1985 });
  assert.deepEqual(plain(match.filmOfHeadline("The Devil's Rejects (2005) -  4K UHD + Blu-ray Limited Edition")), { title: normaliseTitle("The Devil's Rejects"), year: 2005 });
  const index = new Map([[normaliseTitle("Mystic River"), { years: new Set([2003]), status: "owned" }], [normaliseTitle("Crime Wave"), { years: new Set([1954]), status: "wanted" }]]);
  assert.equal(match.matchFilm("Mystic River 4K Blu-ray", index), "owned");
  assert.equal(match.matchFilm("Crime Wave (1985) Blu-ray", index), undefined, "a different year is a different film");
  assert.equal(match.matchFilm("Criterion Announces March Releases", index), undefined);
  assert.equal(match.collectsLabel(new Set(["the criterion collection"]), "Criterion"), true);
});
