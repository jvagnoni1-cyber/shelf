import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { loadModule } from "../scripts/import-tmdb.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const { toEditionRow, fromEditionRow, mergeEditions, mergeState, hashOf, usernameProblem } = loadModule(path.join(root, "lib", "cloud-sync.ts"));
const plain = (value) => JSON.parse(JSON.stringify(value));
const item = (id, extra = {}) => ({ id, status: "owned", title: `Film ${id}`, year: 2000, director: "D", genre: "Drama", format: "Blu-ray", packaging: "Standard", edition: "", region: "B", date: "", notes: "", artworkUrl: "", label: "", pressingYear: "", country: "", discCount: "", extras: "", addedAt: 1000, ...extra });
const row = (it, at, extra = {}) => ({ ...plain(toEditionRow(it)), updated_at: at, ...extra });
const T1 = "2026-01-01T00:00:00Z", T2 = "2026-02-01T00:00:00Z";

// The base after a sync where both sides held these items.
function syncedBase(items, at = T1) {
  return mergeEditions(items, items.map((it) => row(it, at)), {}).base;
}

test("rows keep private fields and only bundled artwork", () => {
  const r = toEditionRow(item("a", { price: 25.555, value: 40, notes: "n", source: "eBay", condition: "used", date: "2024-01-02", artworkUrl: "idb:abc", cover: "/posters/0123456789abcdef.webp" }));
  assert.equal(r.price, 25.56);
  assert.equal(r.worth, 40);
  assert.equal(r.artwork_url, "");
  assert.equal(r.cover, "/posters/0123456789abcdef.webp");
  assert.equal(r.bought_on, "2024-01-02");
  const back = fromEditionRow(r, item("a", { artworkUrl: "idb:abc" }));
  assert.equal(back.artworkUrl, "idb:abc", "an uploaded photo on this device survives a pull");
  assert.equal(back.value, 40);
});

test("first sync uploads the device's collection and downloads the account's", () => {
  const result = mergeEditions([item("a")], [row(item("b"), T1)], {});
  assert.deepEqual(plain(result.upserts.map((r) => r.id)), ["a"]);
  assert.deepEqual(plain(result.items.map((i) => i.id)).sort(), ["a", "b"]);
  assert.equal(result.pulled, 1);
});

test("an edit on this device is pushed; an edit elsewhere is pulled", () => {
  const a = item("a"), b = item("b");
  const base = syncedBase([a, b]);
  const local = [{ ...a, title: "Edited here" }, b];
  const remote = [row(a, T1), row({ ...b, title: "Edited there" }, T2)];
  const result = mergeEditions(local, remote, base);
  assert.deepEqual(plain(result.upserts.map((r) => [r.id, r.title])), [["a", "Edited here"]]);
  assert.equal(result.items.find((i) => i.id === "b").title, "Edited there");
  assert.equal(result.items.find((i) => i.id === "a").title, "Edited here");
});

test("deletes travel both ways, and an edit beats a delete", () => {
  const a = item("a"), b = item("b"), c = item("c");
  const base = syncedBase([a, b, c]);
  // a deleted here; b deleted elsewhere; c deleted here but edited elsewhere.
  const local = [b];
  const remote = [row(a, T1), row(b, T2, { deleted: true }), row({ ...c, title: "Kept" }, T2)];
  const result = mergeEditions(local, remote, base);
  assert.deepEqual(plain(result.upserts.map((r) => [r.id, r.deleted])), [["a", true]]);
  assert.equal(result.upserts[0].price, null, "a deleted row keeps no private details");
  assert.deepEqual(plain(result.items.map((i) => [i.id, i.title])), [["c", "Kept"]]);
});

test("when both sides changed, this device wins", () => {
  const a = item("a");
  const base = syncedBase([a]);
  const result = mergeEditions([{ ...a, title: "Mine" }], [row({ ...a, title: "Theirs" }, T2)], base);
  assert.deepEqual(plain(result.upserts.map((r) => r.title)), ["Mine"]);
  assert.equal(result.items[0].title, "Mine");
});

test("nothing moves when nothing changed", () => {
  const a = item("a");
  const base = syncedBase([a]);
  const result = mergeEditions([a], [row(a, T1)], base);
  assert.equal(result.upserts.length, 0);
  assert.equal(result.pulled, 0);
  assert.ok(result.base.a);
});

test("state: push, pull or leave", () => {
  const empty = { shelf: [], ratings: {}, shelf_theme: "den", bookends: {}, poster_choices: {} };
  const mine = { ...empty, shelf: ["heat::1995"] };
  const remote = { ...empty, shelf: ["alien::1979"], updated_at: T2 };
  assert.equal(mergeState(mine, null), "push");
  assert.equal(mergeState(empty, remote), "pull", "a new device takes the account's shelf");
  assert.equal(mergeState(mine, remote), "push", "first sync of a device with its own shelf keeps it");
  const base = { hash: hashOf(mine), at: T1 };
  assert.equal(mergeState(mine, remote, base), "pull");
  assert.equal(mergeState({ ...mine, shelf_theme: "noir" }, { ...remote, updated_at: T1 }, base), "push");
  assert.equal(mergeState(mine, { ...mine, updated_at: T2 }, base), "none");
});

test("usernames", () => {
  assert.equal(usernameProblem("ab"), "At least 3 characters.");
  assert.equal(usernameProblem("Bad Name"), "Use lower-case letters, numbers and _ only.");
  assert.equal(usernameProblem("good_name1"), "");
});
