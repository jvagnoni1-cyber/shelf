import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { loadModule } from "../scripts/import-tmdb.mjs";
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (file) => readFile(path.join(root, file), "utf8");
const plain = (value) => JSON.parse(JSON.stringify(value));
const lib = loadModule(path.join(root, "lib/curated-shelves.ts"));
const make = (id, more = {}) => lib.cleanShelf({ id: id.padEnd(12, "0"), title: id, films: [{ key: "heat::1995", title: "Heat", year: 1995 }], madeAt: 1, ...more });
const row = (shelf, at) => ({ ...lib.toShelfRow(shelf), updated_at: at });
const ids = (list) => plain(list.map((shelf) => shelf.id));
const T1 = "2026-01-01T00:00:00Z", T2 = "2026-02-01T00:00:00Z";

test("a shelf from anywhere is cut down to what is allowed", () => {
  const shelf = lib.cleanShelf({ id: "abcdefabcdef", title: "x".repeat(99), theme: "evil", visibility: "everyone", films: [
    { key: "a::1", title: "A", cover: "https://evil.example/x.png", price: 40, notes: "secret" }, { key: "a::1", title: "A again" }, { title: "no key" }, ...Array.from({ length: 40 }, (_, n) => ({ key: `f${n}::1`, title: `F${n}` }))] });
  assert.equal(shelf.title.length, 60);
  assert.equal(shelf.theme, "den");
  assert.equal(shelf.visibility, "private", "anything unknown is private");
  assert.equal(shelf.films.length, 30);
  assert.deepEqual(plain(shelf.films[0]), { key: "a::1", title: "A" });
  assert.equal(lib.cleanShelf({ id: "short" }), null);
  assert.match(lib.newShelfId(), /^[A-Za-z0-9]{16}$/);
  assert.notEqual(lib.newShelfId(), lib.newShelfId());
});

test("syncing: new, changed here, changed there, removed", () => {
  const a = make("a"), b = make("b"), base = { [a.id]: { hash: lib.shelfHash(a), at: T1 } };
  let out = lib.mergeShelves([a], [], {});
  assert.deepEqual(ids(out.sends), [a.id]);
  out = lib.mergeShelves([], [row(b, T1)], {});
  assert.deepEqual([ids(out.shelves), out.sends.length], [[b.id], 0]);
  const mine = { ...a, title: "Mine" }, theirs = { ...a, title: "Theirs" };
  assert.equal(lib.mergeShelves([mine], [row(a, T1)], base).sends[0].title, "Mine");
  assert.equal(lib.mergeShelves([a], [row(theirs, T2)], base).shelves[0].title, "Theirs");
  assert.equal(lib.mergeShelves([mine], [row(theirs, T2)], base).shelves[0].title, "Mine", "a change here wins");
  const gone = { ...a, deleted: true, films: [], title: "" };
  assert.equal(lib.mergeShelves([gone], [row(a, T1)], base).sends[0].deleted, true);
  assert.deepEqual(plain(lib.mergeShelves([gone], [row(gone, T2)], base).shelves), []);
  assert.deepEqual(plain(lib.mergeShelves([a], [row(gone, T2)], base).shelves), [], "removed on another device");
  assert.deepEqual(plain(lib.toShelfRow({ ...a, deleted: true }).films), [], "nothing left behind");
});

test("case details never look like a change, but do get sent", () => {
  const a = make("a"), base = { [a.id]: { hash: lib.shelfHash(a), at: T1 } };
  const detailed = { ...a, films: [{ ...a.films[0], format: "4K UHD" }] };
  assert.equal(lib.mergeShelves([detailed], [row({ ...a, title: "Newer" }, T2)], base).shelves[0].title, "Newer");
  assert.equal(lib.mergeShelves([detailed], [row(a, T1)], base).sends.length, 1);
  assert.equal(lib.mergeShelves([a], [row(a, T1)], base).sends.length, 0);
});

test("blank shelves stay on the device; restored ones come back private", () => {
  const blank = lib.cleanShelf({ id: "blankblankbl" });
  assert.equal(lib.mergeShelves([blank], [], {}).sends.length, 0);
  const a = make("a"), open = make("b", { visibility: "public" });
  const result = lib.restoreShelves([a], [{ ...a, title: "Old" }, open, blank, { nonsense: true }]);
  assert.equal(result.added, 1);
  assert.equal(result.shelves.find((shelf) => shelf.id === a.id).title, "a");
  assert.equal(result.shelves.find((shelf) => shelf.id === open.id).visibility, "private");
  assert.equal(lib.restoreShelves([a], undefined).added, 0, "backups from before shelves existed");
});

test("the database never returns a private shelf", async () => {
  const sql = await read("supabase/curated-shelves.sql");
  assert.match(sql, /default 'private'/);
  assert.match(sql, /c\.visibility in \('link', 'public'\) or c\.user_id = auth\.uid\(\)/);
  assert.match(sql, /not c\.deleted and c\.visibility = 'public'/);
  assert.doesNotMatch(sql, /grant [a-z, ]+ on public\.curated_shelves to [^;]*anon/);
  assert.ok((await read("supabase/schema.sql")).includes(sql.trim()));
  assert.match(await read("app/page.tsx"), /shelves: curated\.shelves/, "shelves are in the backup");
});
