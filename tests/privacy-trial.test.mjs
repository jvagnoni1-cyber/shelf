import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { loadModule } from "../scripts/import-tmdb.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (file) => readFile(path.join(root, file), "utf8");
const plain = (value) => JSON.parse(JSON.stringify(value));

test("twenty films without an account, no limit with one, never below zero", () => {
  const { trialRoom, TRIAL_LIMIT } = loadModule(path.join(root, "lib/trial.ts"));
  assert.equal(TRIAL_LIMIT, 20);
  assert.equal(trialRoom(0, false), 20);
  assert.equal(trialRoom(20, false), 0);
  assert.equal(trialRoom(150, false), 0, "a bigger collection made before the limit just can't grow");
  assert.equal(trialRoom(150, true), Infinity);
});

test("restoring a backup is never limited", async () => {
  const page = await read("app/page.tsx");
  const restore = page.slice(page.indexOf("async function restoreBackup"), page.indexOf("// Accounts: this device's data syncs"));
  assert.ok(restore.length > 500);
  assert.doesNotMatch(restore, /needsAccount|trialRoom/);
});

test("new accounts start private and private columns stay out of what others read", async () => {
  const sql = await read("supabase/privacy.sql");
  for (const column of ["show_collection", "show_wantlist", "show_ratings"]) assert.match(sql, new RegExp(`alter column ${column} set default false`));
  assert.ok((await read("supabase/schema.sql")).includes(sql.trim()));
  for (const column of ["price", "worth", "condition", "grade", "source", "bought_on", "notes", "poster_choices"]) assert.doesNotMatch(sql.replace(/--.*/g, ""), new RegExp(`\\b${column}\\b`), column);
});

test("case details never make a device look changed", () => {
  const { mergeState, stateHash, casesAreOld } = loadModule(path.join(root, "lib/cloud-sync.ts"));
  const old = { shelf: ["a::1"], ratings: {}, shelf_theme: "den", bookends: { left: "camera" }, poster_choices: {} };
  const updated = { ...old, bookends: { left: "camera", cases: { "a::1": { format: "DVD" } } } };
  const base = { hash: stateHash(old), at: "2026-01-01T00:00:00Z" };
  const newer = { ...old, shelf: ["b::2"], updated_at: "2026-02-01T00:00:00Z" };
  assert.equal(mergeState(updated, newer, base), "pull", "the newer shelf wins");
  assert.equal(casesAreOld(updated, newer), false);
  assert.equal(casesAreOld(updated, { ...old, updated_at: base.at }), true);
  assert.equal(casesAreOld(updated, { ...updated, updated_at: base.at }), false);
  assert.equal(casesAreOld(updated, null), false);
});

test("the shelf carries its cases, but never a person's own photo", () => {
  const { shelfCases, shelfCase } = loadModule(path.join(root, "lib/shelf-cases.ts"));
  const cases = plain(shelfCases([
    { key: "a::1", title: "A", coverSrc: "/posters/0123456789abcdef.webp", format: "4K UHD", label: "Criterion", catalogue: 3 },
    { key: "b::2", title: "B", coverSrc: "blob:https://x/1", format: "VHS" },
    { key: "c::3", title: "C", coverSrc: "/posters/0123456789abcdef.webp" },
  ]));
  assert.deepEqual(cases, { "a::1": { format: "4K UHD", label: "Criterion", catalogue: "3", cover: "/posters/0123456789abcdef.webp" }, "b::2": { format: "VHS" } });
  assert.equal(shelfCase({ x: { cover: "https://evil.example/x.png", format: 4 } }, "x").cover, undefined);
  assert.equal(shelfCase(null, "x"), undefined);
});
