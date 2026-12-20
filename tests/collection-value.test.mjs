import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { loadModule } from "../scripts/import-tmdb.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const { valueCollection, percentile } = loadModule(path.join(root, "lib", "collection-value.ts"));
const item = (id, format, price, value, status = "owned", extra = {}) => ({ id, status, title: id, format, price, value, ...extra });
const plain = (value) => JSON.parse(JSON.stringify(value));

test("worth comes from your value, then price paid, then format and overall averages", () => {
  const result = valueCollection([
    item("a", "4K UHD", 40, 80), // yours: 80
    item("b", "4K UHD", 30),     // paid: 30
    item("c", "4K UHD"),         // 4K average of 80 and 30: 55
    item("d", "DVD"),            // no DVD worth known: overall average of 80, 30 = 55
    item("e", "Blu-ray", 20, undefined, "wanted"), // wantlist: ignored
  ]);
  const worth = Object.fromEntries(result.items.map((entry) => [entry.item.id, [entry.worth, entry.source]]));
  assert.deepEqual(worth, { a: [80, "yours"], b: [30, "paid"], c: [55, "format"], d: [55, "average"] });
  assert.equal(result.count, 4);
  assert.equal(result.totalWorth, 220);
  assert.equal(result.totalPaid, 70);
  assert.equal(result.averagePaid, 35);
  assert.equal(result.change, 40); // only "a" has both: 80 - 40
  assert.equal(result.changeCount, 1);
  assert.deepEqual(plain(result.sources), { yours: 1, paid: 1, similar: 0, format: 1, average: 1, none: 0 });
  // Ranges: both numbers known -> their span; one -> a point; estimated -> middle half of the group.
  const range = Object.fromEntries(result.items.map((entry) => [entry.item.id, [entry.low, entry.high]]));
  assert.deepEqual(range, { a: [40, 80], b: [30, 30], c: [42.5, 67.5], d: [42.5, 67.5] });
  assert.equal(result.totalLow, 155);
  assert.equal(result.totalHigh, 245);
  assert.equal(result.items[0].item.id, "a");
  assert.deepEqual(JSON.parse(JSON.stringify(result.byFormat.map((row) => [row.format, row.count, row.paid, row.worth]))), [["4K UHD", 3, 70, 165], ["DVD", 1, 0, 55]]);
});

test("with no prices at all, nothing is invented", () => {
  const result = valueCollection([item("a", "DVD"), item("b", "Blu-ray")]);
  assert.equal(result.totalWorth, 0);
  assert.equal(result.sources.none, 2);
  assert.equal(result.averagePaid, 0);
});

test("estimates prefer editions in the same format and condition", () => {
  const result = valueCollection([
    item("new4k", "4K UHD", 50, undefined, "owned", { condition: "new" }),
    item("used4k", "4K UHD", 20, undefined, "owned", { condition: "used" }),
    item("unpriced", "4K UHD", undefined, undefined, "owned", { condition: "used" }),
  ]);
  const unpriced = result.items.find((entry) => entry.item.id === "unpriced");
  assert.deepEqual([unpriced.worth, unpriced.source], [20, "similar"]);
  assert.deepEqual(plain(result.byCondition), [
    { condition: "new", count: 1, priced: 1, averagePaid: 50 },
    { condition: "used", count: 2, priced: 1, averagePaid: 20 },
  ]);
});

test("spending is grouped by store, recorded stores first", () => {
  const result = valueCollection([
    item("a", "Blu-ray", 10, undefined, "owned", { source: "eBay" }),
    item("b", "Blu-ray", 30, undefined, "owned", { source: "eBay" }),
    item("c", "DVD", 5),
    item("d", "DVD", undefined, undefined, "owned", { source: " iMusic " }),
  ]);
  assert.deepEqual(plain(result.byStore), [
    { store: "eBay", count: 2, priced: 2, paid: 40, averagePaid: 20 },
    { store: "iMusic", count: 1, priced: 0, paid: 0, averagePaid: 0 },
    { store: "Not recorded", count: 1, priced: 1, paid: 5, averagePaid: 5 },
  ]);
});

test("percentile interpolates", () => {
  assert.equal(percentile([10], 0.25), 10);
  assert.equal(percentile([40, 10, 20, 30], 0.5), 25);
});
