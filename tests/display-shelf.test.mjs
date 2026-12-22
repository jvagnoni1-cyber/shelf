import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import ts from "typescript";

// spineStyleFor is a pure function; compile just that export.
const source = fs.readFileSync(new URL("../components/display-shelf.tsx", import.meta.url), "utf8");
const fn = source.slice(source.indexOf("export function spineStyleFor"), source.indexOf("// Every slot is a DVD case tall"));
const js = ts.transpileModule(fn, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
const exports = {};
new Function("exports", js)(exports);
const { spineStyleFor } = exports;

test("spines follow the owned edition: Criterion label first, then format", () => {
  assert.equal(spineStyleFor("Blu-ray", "The Criterion Collection"), "criterion");
  assert.equal(spineStyleFor("4K UHD", ""), "uhd");
  assert.equal(spineStyleFor("Blu-ray", "Arrow"), "bluray");
  assert.equal(spineStyleFor("DVD", ""), "dvd");
  assert.equal(spineStyleFor("VHS", "Criterion"), "vhs");
  assert.equal(spineStyleFor(undefined, undefined), "plain");
});
