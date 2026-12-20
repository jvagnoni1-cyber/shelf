import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { loadModule } from "../scripts/import-tmdb.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const { valueCollection } = loadModule(path.join(root, "lib", "collection-value.ts"));
const item = (id, format, price, value, status = "owned") => ({ id, status, title: id, format, price, value });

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
  assert.deepEqual({ ...result.sources }, { yours: 1, paid: 1, format: 1, average: 1, none: 0 });
  assert.equal(result.items[0].item.id, "a");
  assert.deepEqual(JSON.parse(JSON.stringify(result.byFormat.map((row) => [row.format, row.count, row.paid, row.worth]))), [["4K UHD", 3, 70, 165], ["DVD", 1, 0, 55]]);
});

test("with no prices at all, nothing is invented", () => {
  const result = valueCollection([item("a", "DVD"), item("b", "Blu-ray")]);
  assert.equal(result.totalWorth, 0);
  assert.equal(result.sources.none, 2);
  assert.equal(result.averagePaid, 0);
});
