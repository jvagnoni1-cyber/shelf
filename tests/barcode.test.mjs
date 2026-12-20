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
