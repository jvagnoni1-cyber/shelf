import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { loadModule } from "../scripts/import-tmdb.mjs";
import { directorLine, discFormats, genreFor, hasDiscRelease, likelyOnDisc } from "../scripts/expand-library.mjs";
import { buildPeople } from "../scripts/credit-shards.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const release = (type, note = "") => ({ results: [{ iso_3166_1: "GB", release_dates: [{ type, note }] }] });

test("only films with a disc release count", () => {
  assert.equal(hasDiscRelease(release(4, "Netflix")), false, "digital only, like Train Dreams");
  assert.equal(hasDiscRelease({ results: [] }), false);
  assert.equal(hasDiscRelease(release(5)), true, "a physical release with no note");
  assert.equal(hasDiscRelease(release(5, "VHS")), false, "tape only");
  assert.equal(hasDiscRelease(release(5, "LaserDisc")), false);
  assert.equal(hasDiscRelease(release(5, "DVD / VHS")), true);
  assert.equal(hasDiscRelease(release(5, "BFI Restored 4k Ultra HD Blu-ray")), true);
});

test("disc formats are read from release notes in a fixed order", () => {
  const dates = { results: [
    { iso_3166_1: "US", release_dates: [{ type: 5, note: "4K Ultra HD / Blu-ray / DVD" }] },
    { iso_3166_1: "GB", release_dates: [{ type: 5, note: "Criterion Collection" }, { type: 3, note: "DVD" }] },
  ] };
  assert.deepEqual(discFormats(dates), ["Criterion", "4K", "Blu-ray", "DVD"]);
  assert.deepEqual(discFormats(release(5)), []);
});

test("directors and genres map onto the library's format", () => {
  assert.equal(directorLine([{ name: "Joel Coen", job: "Director" }, { name: "Ethan Coen", job: "Director" }, { name: "Joel Coen", job: "Director" }, { name: "Roger Deakins", job: "Director of Photography" }]), "Joel Coen and Ethan Coen");
  assert.equal(genreFor([{ name: "Science Fiction" }, { name: "Action" }]), "Sci-Fi");
  assert.equal(genreFor([]), "Drama");
});

test("shards are stable and spread across 256 files", () => {
  const { shardOf } = loadModule(path.join(root, "lib", "credit-shards.ts"));
  assert.equal(shardOf("jason-statham"), shardOf("jason-statham"));
  assert.match(shardOf("jason-statham"), /^[0-9a-f]{2}$/);
  const used = new Set(Array.from({ length: 4000 }, (_, index) => shardOf(`film ${index}::2000`)));
  assert.ok(used.size > 240);
});

test("people index lists every role a person had on each film once", () => {
  const filmKey = (title, year) => `${title.toLowerCase()}::${year}`;
  const library = [{ title: "Snatch", year: 2000 }, { title: "Crank", year: 2006 }];
  const people = buildPeople(library, {
    "snatch::2000": { cast: [{ name: "Jason Statham", character: "Turkish" }], crew: [{ name: "Guy Ritchie", job: "Director" }, { name: "Guy Ritchie", job: "Screenplay" }] },
    "crank::2006": { cast: [{ name: "Jason Statham", character: "Chev Chelios" }], crew: [] },
    "not-in-library::1999": { cast: [{ name: "Jason Statham" }], crew: [] },
  }, filmKey);
  const statham = people.get("jason-statham");
  assert.equal(statham.films.size, 2);
  assert.equal(statham.films.get("snatch::2000").character, "Turkish");
  assert.deepEqual(people.get("guy-ritchie").films.get("snatch::2000").roles, ["Director", "Writer"]);
});

test("older films and proper cinema releases count as on disc; streaming premieres do not", () => {
  const dates = (...entries) => ({ results: [{ iso_3166_1: "US", release_dates: entries.map(([type, date]) => ({ type, release_date: `${date}T00:00:00.000Z`, note: "" })) }] });
  assert.equal(likelyOnDisc(dates([3, "2001-07-13"]), 2001), true, "before streaming-only films");
  assert.equal(likelyOnDisc(dates([3, "2023-11-22"], [4, "2024-03-01"]), 2023), true, "cinema run, then digital months later");
  assert.equal(likelyOnDisc(dates([3, "2025-11-07"], [4, "2025-11-21"]), 2025), false, "Train Dreams: two weeks in cinemas, then Netflix");
  assert.equal(likelyOnDisc(dates([4, "2025-02-14"]), 2025), false, "straight to streaming");
  assert.equal(likelyOnDisc(dates([4, "2025-02-14"], [5, "2025-06-01"]), 2025), true, "a disc release wins");
  const now = Date.parse("2026-12-20T00:00:00Z");
  assert.equal(likelyOnDisc(dates([3, "2026-12-15"]), 2026, now), false, "still in cinemas");
  assert.equal(likelyOnDisc(dates([3, "2026-08-01"]), 2026, now), true, "out long enough to be on disc");
});

test("the library has no repeated films, every expansion poster is bundled, and no streaming-only films", async () => {
  const fs = await import("node:fs");
  const { FILM_LIBRARY } = loadModule(path.join(root, "app", "film-library.ts"));
  const { filmKey } = loadModule(path.join(root, "lib", "film-keys.ts"));
  const keys = FILM_LIBRARY.map((film) => filmKey(film.title, film.year));
  assert.equal(new Set(keys).size, keys.length);
  assert.ok(FILM_LIBRARY.length > 10000);
  const expansion = JSON.parse(fs.readFileSync(path.join(root, "app", "film-expansion-3.json"), "utf8"));
  for (const film of expansion) assert.ok(fs.existsSync(path.join(root, "public", film.artworkUrl)), `${film.title} poster`);
  for (const key of ["train dreams::2025", "bird box::2018", "glass onion a knives out mystery::2022"]) assert.ok(!keys.includes(key), key);
  for (const key of ["the meg::2018", "crank::2006", "legally blonde::2001"]) assert.ok(keys.includes(key), key);
});
