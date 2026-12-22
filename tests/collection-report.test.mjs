import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { loadModule } from "../scripts/import-tmdb.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const { reportOn, packBubbles } = loadModule(path.join(root, "lib", "collection-report.ts"));
const plain = (value) => JSON.parse(JSON.stringify(value));
let n = 0;
const item = (title, year, director, genre, format = "Blu-ray", extra = {}) => ({ id: `i${++n}`, status: "owned", title, year, director, genre, format, label: "", addedAt: n, ...extra });

test("copies count for formats and labels, films for everything else", () => {
  const report = reportOn([
    item("Heat", 1995, "Michael Mann", "Crime", "4K UHD", { label: "criterion" }),
    item("Heat", 1995, "", "", "VHS"),
    item("Fargo", 1996, "Joel Coen and Ethan Coen", "Crime", "DVD", { label: "The Criterion Collection" }),
    item("Blood Simple", 1984, "Joel and Ethan Coen", "Crime", "LaserDisc", { label: "Arrow" }),
    item("Vertigo", 1958, "Alfred Hitchcock", "Mystery", "Blu-ray", { status: "wanted" }),
  ], (id) => id === "i1" ? 4.5 : 0);
  assert.deepEqual([report.editions, report.films, report.directorCount], [4, 3, 3]);
  assert.deepEqual(plain(report.formats), [{ name: "VHS", count: 1 }, { name: "DVD", count: 1 }, { name: "4K UHD", count: 1 }, { name: "Other", count: 1 }]);
  assert.deepEqual(plain(report.directors).map((row) => [row.name, row.count]), [["Ethan Coen", 2], ["Joel Coen", 2], ["Michael Mann", 1]]);
  assert.deepEqual(plain(report.genres), [{ name: "Crime", count: 3 }]);
  assert.deepEqual(plain(report.labels).map((row) => row.count), [2, 1]);
  assert.equal(report.unlabelled, 1);
  assert.deepEqual([report.best.length, report.best[0].item.title], [1, "Heat"]);
  assert.equal(report.headline, "", "too few films to generalise");
});

test("decades keep their gaps, and the headline names clear leaders only", () => {
  const films = [1954, 1991, 1992, 1995, 1999, 2001].map((year, index) => item(`Film ${index}`, year, "A B", index % 2 ? "Drama" : "Crime"));
  const report = reportOn(films);
  assert.deepEqual(plain(report.decades).map((row) => [row.decade, row.count]), [[1950, 1], [1960, 0], [1970, 0], [1980, 0], [1990, 4], [2000, 1]]);
  assert.equal(report.headline, "Mostly Blu-ray and strongest in the 1990s.");
});

test("an empty collection makes an empty report", () => {
  const report = reportOn([]);
  assert.deepEqual([report.editions, report.decades.length, report.headline, packBubbles([], 340, 78).bubbles.length], [0, 0, "", 0]);
});

test("bubbles: area matches the count, none overlap, all stay in the box", () => {
  for (const counts of [[5], [3, 3], [2, 1, 1], [200, 90, 70, 40, 12, 5, 2, 1], [1, 1, 1, 1, 1, 1, 1, 1]]) {
    const { bubbles, height } = packBubbles(counts.map((count, index) => ({ name: `g${index}`, count })), 340, 78);
    assert.equal(bubbles.length, counts.length);
    for (const [index, a] of bubbles.entries()) {
      assert.ok(a.x - a.r > -0.01 && a.x + a.r < 340.01 && a.y - a.r > -0.01 && a.y + a.r < height + 0.01);
      assert.ok(Math.abs((a.r / bubbles[0].r) ** 2 - a.count / bubbles[0].count) < 1e-6);
      for (const b of bubbles.slice(index + 1)) assert.ok(Math.hypot(a.x - b.x, a.y - b.y) > a.r + b.r);
    }
  }
});
