import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { loadModule } from "../scripts/import-tmdb.mjs";
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const { compareCollections, describeCopies } = loadModule(path.join(root, "lib/compare.ts"));
const own = (title, year, more = {}) => ({ title, year, status: "owned", ...more }), want = (title, year) => ({ title, year, status: "wanted" });
const titles = (list) => JSON.stringify(list.map((film) => film.title));

test("comparing two collections", () => {
  const out = compareCollections(
    [own("Heat", 1995, { format: "4K UHD" }), own("Heat", 1995, { format: "DVD" }), own("Alien", 1979), want("Ran", 1985), want("The Thing", 1982), own("Life of Brian", 1979)],
    [own("Heat", 1995, { format: "Blu-ray", label: "Arrow" }), own("Ran", 1985), want("Alien", 1979), want("The Thing", 1982), own("Monty Python's Life of Brian", 1979), own("The Abyss", 1989)]);
  assert.equal(titles(out.both), JSON.stringify(["Heat", "Life of Brian"]), "the same film under two names is one film");
  assert.equal(titles(out.theyHaveYouWant), '["Ran"]');
  assert.equal(titles(out.youHaveTheyWant), '["Alien"]');
  assert.equal(titles(out.onlyThem), '["The Abyss","Ran"]', "sorted without The");
  assert.equal(titles(out.onlyYou), '["Alien"]');
  assert.equal(describeCopies(out.both[0].mine), "4K UHD, DVD");
  assert.equal(describeCopies(out.both[0].theirs), "Arrow · Blu-ray");
  assert.equal(compareCollections([own("Heat", 1986)], [own("Heat", 1995)]).both.length, 0, "a remake isn't the same film");
});

test("Explore lists only public shelves by people who can be found", async () => {
  const sql = await readFile(path.join(root, "supabase/explore.sql"), "utf8");
  assert.match(sql, /c\.visibility = 'public' and not c\.deleted and p\.show_profile/);
  assert.match(sql, /revoke all on public\.saved_shelves from anon, authenticated, public/);
  assert.doesNotMatch(sql, /grant [a-z, ]+ on public\.saved_shelves/);
  assert.ok((await readFile(path.join(root, "supabase/schema.sql"), "utf8")).includes(sql.trim()));
});
