import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { loadModule } from "../scripts/import-tmdb.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const lib = (name) => loadModule(path.join(root, "lib", name));
const { splitCondition, conditionId, conditionLabel, conditionFrom, gradeFrom } = lib("conditions.ts");
const { toEditionRow, fromEditionRow, mergeEditions } = lib("cloud-sync.ts");
const { formatFrom } = lib("csv-import.ts");
const { editionFromProduct } = lib("barcode-match.ts");
const { searchFilms } = lib("film-search.ts");
const plain = (value) => JSON.parse(JSON.stringify(value));
const T1 = "2026-01-01T00:00:00Z", T2 = "2026-02-01T00:00:00Z";
const item = (extra = {}) => ({ id: "a", status: "owned", title: "Heat", year: 1995, director: "", genre: "", format: "VHS", packaging: "Standard", edition: "", region: "", date: "", notes: "", artworkUrl: "", label: "", pressingYear: "", country: "", discCount: "", extras: "", addedAt: 1, ...extra });

test("a grade always travels with a new or used value the database accepts", () => {
  assert.deepEqual(plain(splitCondition("ex-rental")), { condition: "used", grade: "ex-rental" });
  assert.deepEqual(plain(splitCondition("sealed")), { condition: "new", grade: "sealed" });
  assert.deepEqual(plain(splitCondition("new")), { condition: "new" });
  assert.deepEqual(plain(splitCondition("")), {});
  assert.equal(conditionId({ condition: "used", grade: "good" }), "good");
  assert.equal(conditionLabel({ condition: "used" }), "Second-hand");
  assert.equal(gradeFrom("good", "new"), undefined, "a grade that contradicts the condition is dropped");
});

test("spreadsheet conditions", () => {
  const cases = { "Ex-rental": "ex-rental", "Like New": "like-new", Sealed: "sealed", "New (sealed)": "sealed", "Brand new": "new", Mint: "new", "Very good": "good", Acceptable: "fair", "Second-hand": "used", "": undefined, whatever: undefined };
  for (const [text, id] of Object.entries(cases)) assert.equal(conditionFrom(text), id, text);
});

test("before the database has grades: never sent, never lost on this device", () => {
  const local = item({ condition: "used", grade: "good" });
  const first = mergeEditions([local], [], {});
  assert.ok(!("grade" in first.upserts[0]));
  const row = { ...plain(toEditionRow(local)), updated_at: T1 };
  const synced = mergeEditions([local], [row], {});
  assert.equal(synced.upserts.length, 0);
  const pulled = mergeEditions([local], [{ ...row, notes: "from the laptop", updated_at: T2 }], synced.base);
  assert.deepEqual([pulled.items[0].notes, pulled.items[0].grade], ["from the laptop", "good"]);
});

test("once the database has grades: sent up once, then in step, and pulled elsewhere", () => {
  const local = item({ condition: "used", grade: "good" });
  const old = { ...plain(toEditionRow(local)), updated_at: T1 };
  const base = mergeEditions([local], [old], {}).base;
  const up = mergeEditions([local], [{ ...old, grade: null }], base);
  assert.equal(up.upserts[0].grade, "good");
  const row = { ...plain(up.upserts[0]), updated_at: T2 };
  assert.equal(mergeEditions([local], [row], base).upserts.length, 0);
  assert.equal(mergeEditions([], [row], {}).items[0].grade, "good");
  assert.equal(fromEditionRow({ ...row, condition: "new" }).grade, undefined);
  const plainItem = item({ condition: "new" });
  const plainRow = { ...plain(toEditionRow(plainItem)), updated_at: T1 };
  const plainBase = mergeEditions([plainItem], [plainRow], {}).base;
  assert.equal(mergeEditions([plainItem], [{ ...plainRow, grade: null }], plainBase).upserts.length, 0, "adding the column re-sends nothing ungraded");
});

test("tapes are recognised in spreadsheets and product names", () => {
  for (const text of ["VHS", "Video cassette", "PAL VHS tape"]) assert.equal(formatFrom(text), "VHS");
  const tape = editionFromProduct("The Castle (1997) VHS");
  assert.deepEqual([tape.title, tape.year, tape.format], ["The Castle", 1997, "VHS"]);
});

test("film search puts the exact title first", () => {
  const films = [{ title: "Heathers", year: 1989 }, { title: "The Heat", year: 2013 }, { title: "Heat", year: 1995 }];
  assert.deepEqual(plain(searchFilms(films, "heat")).map((film) => film.title), ["Heat", "The Heat", "Heathers"]);
});
