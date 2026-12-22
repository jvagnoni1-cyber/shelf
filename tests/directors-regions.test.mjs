import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { loadModule } from "../scripts/import-tmdb.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const { directorOptions, creditIncludes } = loadModule(path.join(root, "lib", "directors.ts"));
const { regionOptions, regionWarning } = loadModule(path.join(root, "lib", "regions.ts"));
const plain = (value) => JSON.parse(JSON.stringify(value));

test("one filter entry per director, however the credit is spelled", () => {
  assert.deepEqual(plain(directorOptions(["Alejandro Gonzalez Inarritu", "Alejandro G. Inarritu", "Alejandro González Iñárritu", "Alejandro G. Iñárritu"])), ["Alejandro González Iñárritu"]);
  assert.deepEqual(plain(directorOptions(["Bong Joon-ho", "Bong Joon Ho", "Bong Joon-ho"])), ["Bong Joon-ho"]);
  assert.deepEqual(plain(directorOptions(["Joel Coen and Ethan Coen", "Ethan Coen and Joel Coen", ""])), ["Ethan Coen", "Joel Coen"]);
});

test("choosing a director finds every spelling and shared credits, and nobody else", () => {
  assert.ok(creditIncludes("Alejandro G. Inarritu", "Alejandro González Iñárritu"));
  assert.ok(creditIncludes("Ethan Coen and Joel Coen", "Joel Coen"));
  assert.ok(!creditIncludes("George T. Miller", "George Miller"));
  assert.ok(!creditIncludes("", "George Miller"));
});

test("regions follow the format and keep a saved value", () => {
  const values = (format, current) => plain(regionOptions(format, current)).map((option) => option.value);
  assert.deepEqual(values("DVD"), ["4", "1", "2", "3", "5", "6", "Free"]);
  assert.deepEqual(values("Blu-ray"), ["B", "A", "C", "Free"]);
  assert.deepEqual(values("VHS"), ["PAL", "NTSC", "SECAM"]);
  assert.ok(values("DVD", "B").includes("B"));
  assert.deepEqual(["A", "C", "1", "B", "4", "Free", "", "PAL", "NTSC"].map((region) => Boolean(regionWarning(region))), [true, true, true, false, false, false, false, false, true]);
});
