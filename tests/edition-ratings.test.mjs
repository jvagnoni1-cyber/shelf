import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { loadModule } from "../scripts/import-tmdb.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const { migrateRatings, editionStars, averageOf, editionKey } = loadModule(path.join(root, "lib", "edition-ratings.ts"));
const keyOf = (title, year) => `${title.toLowerCase()}|${year ?? ""}`;
const plain = (value) => JSON.parse(JSON.stringify(value));

const items = [
  { id: "a", title: "Heat", year: 1995, status: "owned" },
  { id: "b", title: "Heat", year: 1995, status: "owned" },
  { id: "c", title: "Alien", year: 1979, status: "wanted" },
  { id: "d", title: "Jaws", year: 1975, status: "owned" },
];

test("old film ratings move onto every owned edition of that film", () => {
  const moved = migrateRatings({ "heat|1995": 4, "e:b": 2.5 }, items, keyOf);
  assert.deepEqual(plain(moved), { "e:b": 2.5, "e:a": 4 });
});

test("film ratings with no owned edition stay put and nothing changes", () => {
  const ratings = { "alien|1979": 5, "e:d": 3 };
  assert.equal(migrateRatings(ratings, items, keyOf), ratings);
  const fresh = { "e:a": 1 };
  assert.equal(migrateRatings(fresh, items, keyOf), fresh);
});

test("average counts only stars on editions still owned", () => {
  const ratings = { "e:a": 4, "e:d": 3, "e:gone": 1, "heat|1995": 5 };
  const values = editionStars(ratings, ["a", "b", "d"]);
  assert.deepEqual(plain(values), [4, 3]);
  assert.equal(averageOf(values), 3.5);
  assert.equal(averageOf([]), 0);
  assert.equal(editionKey("x"), "e:x");
});
