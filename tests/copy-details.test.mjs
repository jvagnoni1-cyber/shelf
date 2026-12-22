import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { loadModule } from "../scripts/import-tmdb.mjs";
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const lib = (file) => loadModule(path.join(root, "lib", file));
const plain = (value) => JSON.parse(JSON.stringify(value ?? null));
const { cleanCopy, clipText, fillCopy, isOverdue, isWhere, loansOf, loanText, placesOf, today } = lib("copy-details.ts");
const { toEditionRow, mergeEditions } = lib("cloud-sync.ts");
const { packItems, referencedImages, unpackItems } = lib("image-store.ts");
const { detectColumns } = lib("csv-import.ts");
const REF = "idb:0123456789abcdef";
const item = (more = {}) => ({ id: "a", status: "owned", title: "Heat", year: 1995, director: "", genre: "", format: "DVD", packaging: "", edition: "", region: "", date: "", notes: "", artworkUrl: "", label: "", pressingYear: "", country: "", discCount: "", extras: "", addedAt: 1, ...more });
const T1 = "2026-01-01T00:00:00Z", T2 = "2026-02-01T00:00:00Z";
// As the account answers: every column, the owner's id among them.
const server = (it, at, more = {}) => ({ ...plain(toEditionRow(it, true, true)), user_id: "u1", updated_at: at, ...more });

test("copy details are cleaned, and nothing is nothing", () => {
  assert.equal(cleanCopy({ found: "  ", lent: { to: "" }, photos: ["https://evil.example/x.png"] }), undefined);
  assert.deepEqual(plain(cleanCopy({ from: " Dad ", lent: { to: "Sam", on: "soon", due: "2026-03-01" }, photos: [REF, REF], junk: 1 })), { from: "Dad", lent: { to: "Sam", on: "", due: "2026-03-01" }, photos: [REF] });
  assert.equal(clipText("ab😀", 3), "ab", "no half emoji");
  assert.equal(clipText("a\0b", 9), "ab");
});

test("loans and places", () => {
  assert.equal(today(new Date(2026, 2, 5)), "2026-03-05");
  assert.equal(isOverdue({ to: "S", on: "", due: "2026-03-05" }, "2026-03-05"), false, "not late on the day");
  assert.equal(isOverdue({ to: "S", on: "", due: "2026-03-05" }, "2026-03-06"), true);
  assert.match(loanText({ to: "S", on: "2026-03-01", due: "2026-03-05" }, "2026-03-06"), /^Since .*was due/);
  const list = [item({ id: "1", copy: { lent: { to: "S", on: "2026-02-01" } } }), item({ id: "2", copy: { place: "Box 10", lent: { to: "S", on: "2026-03-01", due: "2026-04-01" } } }), item({ id: "3", copy: { place: "Box 2" } }), item({ id: "4", copy: { place: "box 2" } })];
  assert.deepEqual(plain(loansOf(list).map((entry) => entry.id)), ["2", "1"]);
  assert.deepEqual(plain(placesOf(list)), ["Box 2", "Box 10"]);
  assert.equal(list.filter((entry) => isWhere(entry, "at:Box 2")).length, 2);
  assert.equal(list.filter((entry) => isWhere(entry, "lent")).length, 2);
});

test("an edition that came down is not sent back, and never overwrites a newer one", () => {
  const first = mergeEditions([], [server(item(), T1)], {});
  const idle = mergeEditions(first.items, [server(item(), T1)], first.base);
  assert.equal(idle.upserts.length, 0);
  const newer = server(item({ notes: "from the laptop" }), T2);
  assert.equal(mergeEditions(first.items, [newer], first.base).items[0].notes, "from the laptop");
  // A base saved by 12.46, with the owner's id hashed in.
  const { hashOf } = lib("cloud-sync.ts");
  const old = plain(toEditionRow(item())); delete old.deleted;
  const base = { a: { hash: hashOf({ ...old, user_id: "u1" }), at: T1 } };
  const healed = mergeEditions(first.items, [newer], base);
  assert.deepEqual([healed.items[0].notes, healed.upserts.length], ["from the laptop", 0]);
  assert.equal(mergeEditions([item({ notes: "mine" })], [newer], base).upserts[0].notes, "mine", "a real change here still counts");
});

test("a copy's story syncs once the database can hold it; photos never do", () => {
  const mine = item({ copy: { from: "Dad", photos: [REF] } });
  const before = { ...server(item(), T1) }; delete before.copy_details;
  const base = mergeEditions([item()], [before], {}).base;
  const early = mergeEditions([mine], [before], base);
  assert.deepEqual([early.upserts.length, early.items[0].copy.from], [0, "Dad"], "kept here, not sent");
  const sent = mergeEditions([mine], [server(item(), T1)], base).upserts;
  assert.deepEqual(plain(sent[0].copy_details), { from: "Dad" });
  assert.ok(!JSON.stringify(sent).includes("idb:"));
  const lent = server(item({ copy: { from: "Dad", lent: { to: "Sam", on: "2026-03-01" } } }), T2);
  const pulled = mergeEditions([mine], [lent], { a: { hash: mergeEditions([mine], [server(mine, T1)], {}).base.a.hash, at: T1 } });
  assert.deepEqual([pulled.items[0].copy.lent.to, plain(pulled.items[0].copy.photos)], ["Sam", [REF]], "photos here stay");
  const removed = mergeEditions([], [server(mine, T1)], { a: { hash: "x", at: T1 } }).upserts[0];
  assert.deepEqual([removed.deleted, removed.copy_details], [true, null]);
});

test("photos stay references in the saved collection and are never tidied away", async () => {
  const asked = [];
  const store = { put: async () => {}, get: async (ids) => { asked.push(...ids); return new Map(); }, keepOnly: async () => {} };
  const packed = await packItems([item({ copy: { photos: [REF] } })], store);
  assert.ok(referencedImages(packed).has(REF.slice(4)));
  const [back] = await unpackItems(JSON.parse(packed), store);
  assert.deepEqual([plain(back.copy.photos), asked.length], [[REF], 0], "not loaded with the collection");
});

test("a backup adds photos to copies already here, and never replaces any", () => {
  assert.deepEqual(plain(fillCopy({ from: "Dad" }, { from: "x", photos: [REF] })), { from: "Dad", photos: [REF] });
  const here = { photos: ["idb:aaaaaaaaaaaaaaaa"] };
  assert.equal(fillCopy(here, { photos: [REF] }), here);
});

test("the spreadsheet's new columns aren't mistaken for others when imported", () => {
  const { map } = detectColumns([["Title", "Bought from", "Where found", "Given by", "Why kept", "Stored at", "Lent to", "Lent on", "Date bought", "Notes"]]);
  assert.deepEqual(plain(map), { title: 0, source: 1, date: 8, notes: 9 });
});

test("nobody else is ever sent copy details", async () => {
  const schema = await readFile(path.join(root, "supabase/schema.sql"), "utf8");
  const uses = schema.split("\n").filter((line) => line.includes("copy_details") && !line.startsWith("--"));
  assert.ok(uses.length && uses.every((line) => /alter table|check \(/.test(line)), "only the column itself");
});
