import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { loadModule } from "../scripts/import-tmdb.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const colours = loadModule(path.join(root, "lib", "spine-colours.ts"));
const logo = loadModule(path.join(root, "worker", "logo.ts"));

// A width × height image filled by a function of (x, y) → [r, g, b].
function image(width, height, paint) {
  const data = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y += 1) for (let x = 0; x < width; x += 1) {
    const [r, g, b] = paint(x, y);
    data.set([r, g, b, 255], (y * width + x) * 4);
  }
  return data;
}

test("the dominant colour is the strongest hue, not a muddy average", () => {
  // Mostly dark, with a red block and a little blue.
  const data = image(24, 36, (x, y) => (y < 14 ? [200, 30, 30] : x < 3 ? [30, 60, 200] : [20, 18, 16]));
  const result = colours.coloursFromPixels(data, 24, 36);
  const [r, g, b] = colours.rgbOf(result.dominant);
  assert.ok(r > 150 && g < 80 && b < 80, `expected red, got ${result.dominant}`);
  const [ar, , ab] = colours.rgbOf(result.accent);
  assert.ok(ab > ar, `accent should be the blue, got ${result.accent}`);
});

test("a black-and-white poster stays grey", () => {
  const data = image(24, 36, (x) => (x % 2 ? [230, 230, 230] : [20, 20, 20]));
  const [r, g, b] = colours.rgbOf(colours.coloursFromPixels(data, 24, 36).dominant);
  assert.ok(Math.abs(r - g) < 4 && Math.abs(g - b) < 4);
});

test("the focus column follows the busy part of the poster", () => {
  const data = image(24, 36, (x, y) => (x >= 16 && x <= 19 ? ((x + y) % 2 ? [250, 200, 0] : [0, 40, 200]) : [12, 12, 14]));
  const { focusX } = colours.coloursFromPixels(data, 24, 36);
  assert.ok(focusX >= 60 && focusX <= 85, `focusX ${focusX}`);
});

test("fallback colours are fixed per film and readable", () => {
  assert.equal(colours.fallbackColour("abc"), colours.fallbackColour("abc"));
  assert.notEqual(colours.fallbackColour("abc"), colours.fallbackColour("abd"));
  assert.match(colours.fallbackColour("x"), /^#[0-9a-f]{6}$/);
  assert.equal(colours.textOn("#ffffff"), "#111111");
  assert.equal(colours.textOn("#101030"), "#ffffff");
  assert.ok(colours.luminance(colours.deepen("#ff3355")) < 0.08, "deepened colours are dark");
});

test("logo search picks the right film and a usable logo", () => {
  const results = [
    { id: 1, title: "Dune", release_date: "1984-12-14" },
    { id: 2, title: "Dune", release_date: "2021-09-15" },
    { id: 3, title: "Dune: Part Two", release_date: "2024-02-27" },
  ];
  assert.equal(logo.pickMovie(results, "Dune", 2021).id, 2);
  assert.equal(logo.pickMovie(results, "Dune", 1984).id, 1);
  assert.equal(logo.pickMovie(results, "Dune", 2022).id, 2, "a year either side still matches");
  assert.equal(logo.pickMovie(results, "Dune", 1990), undefined, "never a different film");
  assert.equal(logo.pickMovie([{ id: 9, title: "Amélie", release_date: "2001-04-25" }], "Amelie", 2001).id, 9);
  const logos = [
    { file_path: "/a.svg", iso_639_1: "en", aspect_ratio: 3, vote_average: 9, width: 500 },
    { file_path: "/b.png", iso_639_1: "fr", aspect_ratio: 3, vote_average: 9, width: 500 },
    { file_path: "/c.png", iso_639_1: null, aspect_ratio: 1, vote_average: 5, width: 500 },
    { file_path: "/d.png", iso_639_1: "en", aspect_ratio: 2.5, vote_average: 4, width: 500 },
  ];
  assert.equal(logo.pickLogo(logos).file_path, "/d.png");
  assert.equal(logo.pickLogo([logos[0], logos[1]]), undefined);
});

test("long titles split into even lines at spaces", async () => {
  const ts = (await import("typescript")).default;
  const fs = await import("node:fs");
  const src = fs.readFileSync(path.join(root, "components", "movie-spine.tsx"), "utf8");
  const fn = src.slice(src.indexOf("export function titleLines"), src.indexOf("function SpineTitle"));
  const exports = {};
  new Function("exports", ts.transpileModule(fn, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText)(exports);
  const { titleLines } = exports;
  assert.deepEqual(titleLines("Jaws"), ["Jaws"]);
  assert.deepEqual(titleLines("The Lord of the Rings: The Return of the King"), ["The Lord of the Rings:", "The Return of the King"]);
  assert.equal(titleLines("Dr. Strangelove or: How I Learned to Stop Worrying and Love the Bomb").length, 3);
  assert.deepEqual(titleLines("Supercalifragilisticexpialidociousness"), ["Supercalifragilisticexpialidociousness"]);
  for (const title of ["A Very Long Film Title With Many Small Words In It", "Night of the Living Dead"]) assert.equal(titleLines(title).join(" "), title, "no words lost");
});
