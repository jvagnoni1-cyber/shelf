import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { loadModule } from "../scripts/import-tmdb.mjs";
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const lib = (file) => loadModule(path.join(root, "lib", file));
const plain = (value) => JSON.parse(JSON.stringify(value ?? null));
const { atHome, dailyPick, facesOut, shelfWindow, findDoubles, looksBoxed, markWatched, ownedFilms, pickFilm } = lib("owned-films.ts");
const { cleanCopy, fillCopy, syncedCopy, syncedViewing } = lib("copy-details.ts");
const { insuranceList } = lib("insurance.ts");
let n = 0;
const item = (title, year, more = {}) => ({ id: String(++n), status: "owned", title, year, format: "DVD", edition: "", ...more });
const box = item("The Cornetto Trilogy", 2013, { format: "Box Set", copy: { films: [{ title: "Shaun of the Dead", year: 2004 }, { title: "Hot Fuzz", year: 2007, watched: "yes" }] } });
const items = [box, item("Hot Fuzz", 2007), item("Heat", 1995), item("Heat", 1995, { format: "4K UHD", copy: { watched: "2026-01-02" } }), item("Alien", 1979, { copy: { lent: { to: "Sam", on: "" } } }), item("Shaun of the Dead", 2004, { status: "wanted" })];

test("films, not copies: a box stands for what is inside it", () => {
  const films = ownedFilms(items);
  assert.deepEqual(plain(films.map((film) => film.title).sort()), ["Alien", "Heat", "Hot Fuzz", "Shaun of the Dead"]);
  const by = Object.fromEntries(films.map((film) => [film.title, film]));
  assert.equal(by.Heat.watched, "2026-01-02", "watched on either copy");
  assert.equal(by["Hot Fuzz"].watched, "yes");
  assert.equal(atHome(by.Alien).length, 0, "lent out");
});

test("marking watched reaches every copy, and undoing it leaves nothing", () => {
  const marked = markWatched(items, "hot fuzz::2007", "2026-03-01");
  assert.equal(marked[0].copy.films[1].watched, "2026-03-01");
  assert.equal(marked[1].copy.watched, "2026-03-01");
  assert.equal(marked[2], items[2], "others untouched");
  const undone = markWatched(marked, "hot fuzz::2007", undefined);
  assert.equal(undone[1].copy, undefined);
  assert.equal(ownedFilms(undone).find((film) => film.title === "Hot Fuzz").watched, undefined);
  assert.equal(markWatched(items, "shaun of the dead::2004", "yes")[5], items[5], "the wantlist isn't marked");
});

test("a pick doesn't repeat until it has to", () => {
  const pool = [{ key: "a" }, { key: "b" }, { key: "c" }];
  for (const random of [0, 0.5, 0.999, 1]) assert.equal(pickFilm(pool, ["a", "b"], random).key, "c");
  assert.notEqual(pickFilm(pool, ["a", "b", "c"], 0.999).key, "c", "never the same twice running");
  assert.equal(pickFilm([{ key: "a" }], ["a"], 0.5).key, "a");
  assert.equal(pickFilm([], []), undefined);
});

test("doubles, box overlaps and wanted films already in a box", () => {
  const found = findDoubles(items);
  assert.deepEqual(plain(found.boxed.map((film) => film.title)), ["Hot Fuzz"]);
  assert.deepEqual(plain(found.copies.map((film) => film.title)), ["Heat"]);
  assert.deepEqual(plain(found.wanted.map((entry) => [entry.item.title, entry.box.title])), [["Shaun of the Dead", "The Cornetto Trilogy"]]);
  assert.ok(looksBoxed(box) && looksBoxed(item("Alien Quadrilogy", 2003)) && !looksBoxed(items[2]));
});

test("box contents are cleaned, fit the database, and come back from a backup", () => {
  const copy = cleanCopy({ watched: "someday", films: [{ title: " Heat ", year: "1995" }, { title: "Heat", year: 1995 }, { title: "" }, null, { title: "X", watched: "yes" }] });
  assert.deepEqual(plain(copy), { films: [{ title: "Heat", year: 1995 }, { title: "X", watched: "yes" }] });
  const huge = syncedViewing({ why: "字".repeat(1000), films: Array.from({ length: 40 }, (_, index) => ({ title: "字".repeat(110) + index, year: 2000 })) });
  assert.ok(Buffer.byteLength(JSON.stringify(huge)) <= 10000 && huge.films.length > 5);
  assert.deepEqual(plain(fillCopy({ watched: "yes" }, { from: "Dad", watched: "2020-01-01", lent: { to: "Old loan", on: "" } })), { watched: "yes", from: "Dad" });
});

test("the insurance total uses only the owner's own numbers", () => {
  const list = insuranceList([item("The B", 2000, { value: 50.1, price: 20 }), item("A", 2000, { price: 10.2 }), item("C", 2000), item("D", 2000, { price: 0 }), item("W", 2000, { status: "wanted", price: 99 })]);
  assert.deepEqual(plain([list.total, list.valued, list.missing]), [60.3, 2, 2]);
  assert.deepEqual(plain(list.rows.map((row) => [row.item.title, row.basis])), [["A", "paid"], ["The B", "worth"], ["C", null], ["D", null]].map(([title, basis]) => [title, basis]));
  assert.equal(insuranceList([item("A", 2000, { price: 5 }), item("B", 2000, { value: 9 })], "value").rows[0].item.title, "B");
});

test("watched marks sync in their own column and never bounce back", () => {
  const { mergeEditions, toEditionRow, rowHash } = lib("cloud-sync.ts");
  const film = { ...item("Heat", 1995, { copy: { from: "Dad", watched: "yes" } }), id: "h", director: "", genre: "", packaging: "", region: "", date: "", notes: "", artworkUrl: "", label: "", pressingYear: "", country: "", discCount: "", extras: "", addedAt: 1 };
  assert.deepEqual(plain(syncedCopy(film.copy)), { from: "Dad" }, "not in the column 12.47 rewrites");
  assert.ok(!("viewing" in toEditionRow(film, true, true)), "not sent before the column exists");
  const row = { ...toEditionRow(film, true, true, true), updated_at: "2026-01-02T00:00:00Z" };
  assert.deepEqual(plain(row.viewing), { watched: "yes" });
  const down = mergeEditions([], [row], {});
  assert.equal(down.items[0].copy.watched, "yes");
  assert.equal(mergeEditions(down.items, [row], down.base).upserts.length, 0);
  // Something from a later version that this one drops.
  const later = { ...row, viewing: { watched: "yes", mood: "x" } }, got = mergeEditions([], [later], {});
  assert.equal(mergeEditions(got.items, [later], got.base).upserts.length, 0, "not sent back without it");
  // No column yet: this device's marks stay, and nothing loops.
  const old = { ...row, viewing: undefined }; delete old.viewing; const base = { h: { hash: rowHash(old), at: "2026-01-01T00:00:00Z" } };
  assert.equal(mergeEditions([film], [{ ...old, title: "Heat!" }], base).items[0].copy.watched, "yes");
});

test("Home: one pick a day, a window round the newest, and no bare shelves", () => {
  const pool = Array.from({ length: 40 }, (_, index) => ({ key: `film ${index}::2000` }));
  const day = dailyPick(pool, "2026-12-22");
  assert.equal(dailyPick([...pool].reverse(), "2026-12-22").key, day.key, "order doesn't matter");
  assert.equal(dailyPick(pool.filter((film) => film === day || film.key.includes("1")), "2026-12-22").key, day.key, "nor do other films coming and going");
  const month = new Set(Array.from({ length: 30 }, (_, index) => dailyPick(pool, `2026-06-${index + 1}`).key));
  assert.ok(month.size > 15, `a different film most days (${month.size})`);
  assert.equal(dailyPick([], "2026-12-22"), undefined);
  const list = Array.from({ length: 100 }, (_, index) => index);
  for (const at of [0, 3, 50, 99]) { const part = shelfWindow(list, at, 50); assert.ok(part.length === 50 && part.includes(at)); }
  assert.equal(shelfWindow([1, 2], 1, 50).length, 2);
  const faces = (count) => Array.from({ length: count }, (_, index) => facesOut(count, index, 1)).filter(Boolean).length;
  assert.deepEqual([1, 6, 12, 40].map((count) => count === 1 ? Number(facesOut(1, 0, 0)) : faces(count)), [1, 6, 4, 1]);
});
