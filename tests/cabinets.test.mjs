import test from "node:test";
import assert from "node:assert/strict";
import { readFile, stat } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

test("every cabinet style has its light-on and light-off picture in both sizes", async () => {
  const css = await readFile(path.join(root, "app/globals.css"), "utf8");
  for (const theme of ["den", "gallery", "noir", "neon"]) for (const size of ["wide", "phone"]) for (const light of ["on", "off"]) {
    const file = `cabinets/${theme}-${size}-${light}.webp`;
    assert.ok((await stat(path.join(root, "public", file))).size > 2000, file);
    assert.ok(css.includes(`url("/${file}")`), `${file} is used`);
  }
});

test("the cabinet light is on unless someone turned it off, and is saved with the bookends", async () => {
  const bookends = await readFile(path.join(root, "components/bookends.tsx"), "utf8");
  assert.match(bookends, /name: "", light: true \}/);
  assert.match(bookends, /light: raw\.light !== false/, "shelves saved before the switch are lit");
  assert.match(await readFile(path.join(root, "app/page.tsx"), "utf8"), /onLight=\{\(light\) => changeBookends\(\{ light \}\)\}/);
});
