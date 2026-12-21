import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { loadModule } from "../scripts/import-tmdb.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const match = loadModule(path.join(root, "lib", "barcode-match.ts"));
const worker = loadModule(path.join(root, "worker", "barcode.ts"));
const plain = (value) => JSON.parse(JSON.stringify(value));

test("barcodes are checked and keyed the same way everywhere", () => {
  assert.equal(match.normaliseBarcode("9317731143459"), null, "a wrong check digit is refused");
  assert.equal(match.normaliseBarcode("883929029723"), "0883929029723", "UPC-A gains a leading 0");
  assert.equal(match.normaliseBarcode("0883929029723"), "0883929029723");
  assert.equal(match.normaliseBarcode("9 300000 000002"), "9300000000002", "spaces are ignored");
  assert.equal(match.normaliseBarcode("96385074"), "96385074", "EAN-8");
  assert.equal(match.normaliseBarcode("12345"), null);
  assert.equal(match.normaliseBarcode(""), null);
});

test("a product name gives the film and the edition", () => {
  assert.deepEqual(plain(match.editionFromProduct("Dune: Part Two [4K UHD + Blu-ray] (Steelbook)")),
    { title: "Dune: Part Two", format: "4K UHD", packaging: "Steelbook", edition: "", label: "" });
  assert.deepEqual(plain(match.editionFromProduct("The Thing (1982) Collector's Edition Blu-ray", "Shout! Factory")),
    { title: "The Thing", year: 1982, format: "Blu-ray", packaging: "Collector's Edition", edition: "", label: "Shout! Factory" });
  const criterion = match.editionFromProduct("Seven Samurai (Criterion Collection) [Blu-ray]");
  assert.equal(criterion.title, "Seven Samurai");
  assert.equal(criterion.label, "Criterion");
  assert.equal(criterion.format, "Blu-ray");
  assert.equal(match.editionFromProduct("Jaws (DVD, 1975, Widescreen)").format, "DVD");
  assert.equal(match.editionFromProduct("Jaws (DVD, 1975, Widescreen)").year, 1975);
  assert.equal(match.editionFromProduct("The Lord of the Rings Trilogy Blu-ray Box Set").format, "Box Set");
  assert.equal(match.editionFromProduct("Avatar 3D Blu-ray").format, "3D Blu-ray");
  assert.equal(match.editionFromProduct("Alien 40th Anniversary Edition 4K Ultra HD").edition, "40th Anniversary Edition");
  assert.equal(match.editionFromProduct("Alien 40th Anniversary Edition 4K Ultra HD").title, "Alien");
  assert.equal(match.editionFromProduct("Mad Max: Fury Road - Black & Chrome Edition").title, "Mad Max: Fury Road - Black & Chrome Edition", "unknown words are left for the person to check");
});

const FILMS = [
  { title: "Dune", year: 1984, director: "David Lynch", genre: "Science Fiction" },
  { title: "Dune", year: 2021, director: "Denis Villeneuve", genre: "Science Fiction", discs: ["4K"] },
  { title: "Dune: Part Two", year: 2024, director: "Denis Villeneuve", genre: "Science Fiction" },
  { title: "The Thing", year: 1982, director: "John Carpenter", genre: "Horror" },
  { title: "Alien: Covenant", year: 2017, director: "Ridley Scott", genre: "Science Fiction" },
];

test("the library film is found, and an unsure match asks", () => {
  assert.equal(match.matchLibraryFilm({ title: "Dune: Part Two" }, FILMS).best.year, 2024);
  assert.equal(match.matchLibraryFilm({ title: "Thing" }, FILMS).best.title, "The Thing", "a leading The is optional");
  assert.equal(match.matchLibraryFilm({ title: "Dune", year: 1984 }, FILMS).best.year, 1984, "the year decides");
  const unsure = match.matchLibraryFilm({ title: "Dune" }, FILMS);
  assert.equal(unsure.best, undefined, "two films called Dune and no year: ask");
  assert.deepEqual(plain(unsure.others).map((film) => film.year), [2021, 1984], "known disc releases first");
  const partial = match.matchLibraryFilm({ title: "Alien" }, FILMS);
  assert.equal(partial.best, undefined);
  assert.equal(partial.others[0].title, "Alien: Covenant", "a close title is offered, not chosen");
  assert.deepEqual(plain(match.matchLibraryFilm({ title: "Nothing Like It" }, FILMS)), { others: [] });
});

test("the Worker picks the disc from a lookup and copes with a busy database", async () => {
  assert.equal(worker.pickItem([{ title: "Poster" }, { title: "Heat [Blu-ray]", category: "Media > DVDs & Videos" }]).title, "Heat [Blu-ray]");
  const reply = (status, body) => async () => new Response(JSON.stringify(body), { status });
  assert.deepEqual(plain(await worker.lookupBarcode("0883929029723", reply(200, { code: "OK", items: [{ title: " The Dark Knight [Blu-ray] ", brand: "Warner", category: "Media > DVDs & Videos" }] }))),
    { code: "0883929029723", found: true, name: "The Dark Knight [Blu-ray]", brand: "Warner", category: "Media > DVDs & Videos" });
  assert.deepEqual(plain(await worker.lookupBarcode("9300000000002", reply(200, { code: "OK", items: [] }))), { code: "9300000000002", found: false });
  assert.equal(await worker.lookupBarcode("9300000000002", reply(429, { code: "EXCEED_LIMIT" })), null, "busy is not the same as unknown");
  let asked = "";
  await worker.lookupBarcode("0883929029723", async (url) => { asked = String(url); return new Response("{}", { status: 200 }); });
  assert.match(asked, /upc=883929029723$/, "UPC-A codes are asked for by their 12 digits");
});

test("eBay listings for one barcode become one product name", () => {
  const titles = [
    "BRAND NEW Dune Part Two 4K UHD + Blu-ray Steelbook Region B FREE POST",
    "Dune: Part Two (4K Ultra HD, Steelbook) AUS",
    "Dune Part Two 4K Blu-ray Steelbook *SEALED*",
    "dune part two 4k",
  ];
  const named = plain(match.nameFromListings(titles));
  assert.equal(named.name, "Dune: Part Two 4K UHD Steelbook");
  const edition = plain(match.editionFromProduct(named.name, named.brand));
  assert.equal(edition.title, "Dune: Part Two");
  assert.equal(edition.format, "4K UHD");
  assert.equal(edition.packaging, "Steelbook");
  const specifics = plain(match.nameFromListings(["The Castle DVD Australian Classic"], { title: "The Castle", format: "DVD", year: "1997", label: "Roadshow" }));
  assert.deepEqual(specifics, { name: "The Castle (1997) DVD", brand: "Roadshow" });
  const castle = plain(match.editionFromProduct(specifics.name, specifics.brand));
  assert.deepEqual([castle.title, castle.year, castle.format, castle.label], ["The Castle", 1997, "DVD", "Roadshow"]);
  assert.equal(match.nameFromListings([]), null);
});

test("the Worker asks eBay Australia first, then UPCitemdb", async () => {
  const asked = [];
  const ebaySearch = { itemSummaries: [{ title: "Mad Max Fury Road Blu-ray Region B", categories: [{ categoryName: "DVDs & Blu-ray Discs" }] }, { title: "Mad Max: Fury Road (Blu-ray, 2015)", categories: [{ categoryName: "DVDs & Blu-ray Discs" }] }, { title: "Mad Max Fury Road Soundtrack CD", categories: [{ categoryName: "Music CDs" }] }],
    refinement: { aspectDistributions: [{ localizedAspectName: "Movie/TV Title", aspectValueDistributions: [{ localizedAspectValue: "Mad Max: Fury Road", matchCount: 2 }] }, { localizedAspectName: "Studio", aspectValueDistributions: [{ localizedAspectValue: "Unbranded", matchCount: 5 }, { localizedAspectValue: "Roadshow", matchCount: 2 }] }] } };
  const fetcher = async (url, init = {}) => {
    asked.push(String(url));
    if (String(url).includes("oauth2/token")) return new Response(JSON.stringify({ access_token: "t", expires_in: 7200 }), { status: 200 });
    if (String(url).includes("api.ebay.com/buy")) {
      assert.equal(init.headers["x-ebay-c-marketplace-id"], "EBAY_AU");
      return new Response(JSON.stringify(String(url).includes("9300000000002") ? { total: 0 } : ebaySearch), { status: 200 });
    }
    return new Response(JSON.stringify({ code: "OK", items: [{ title: "Imported Thing [DVD]", category: "Media" }] }), { status: 200 });
  };
  const env = { EBAY_CLIENT_ID: "id", EBAY_CLIENT_SECRET: "secret" };
  const found = plain(await worker.findBarcode("9317731143458", env, fetcher));
  assert.equal(found.name, "Mad Max: Fury Road Blu-ray");
  assert.equal(found.brand, "Roadshow", "Unbranded is ignored");
  assert.ok(!asked.some((url) => url.includes("upcitemdb")), "UPCitemdb is not needed");
  const fallback = plain(await worker.findBarcode("9300000000002", env, fetcher));
  assert.equal(fallback.name, "Imported Thing [DVD]", "eBay has none: UPCitemdb answers");
  asked.length = 0;
  await worker.findBarcode("9317731143458", {}, fetcher);
  assert.ok(asked.every((url) => url.includes("upcitemdb")), "without eBay keys only UPCitemdb is asked");
  const busy = async () => new Response("{}", { status: 429 });
  assert.equal(await worker.findBarcode("9317731143458", {}, busy), null);
});
