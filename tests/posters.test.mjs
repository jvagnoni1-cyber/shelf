import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { loadModule, summarisePosters } from "../scripts/import-tmdb.mjs";
import { ALTERNATES, localPosterPath, planFilm, tmdbFilePath } from "../scripts/bundle-posters.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

test("summarisePosters keeps the best-voted file paths, at most eight", () => {
  const posters = Array.from({ length: 12 }, (_, index) => ({ file_path: `/p${index}.jpg`, vote_average: index, vote_count: 1 }));
  posters.push({ file_path: null, vote_average: 99 });
  const result = summarisePosters({ posters });
  assert.equal(result.length, 8);
  assert.equal(result[0], "/p11.jpg");
  assert.deepEqual(summarisePosters({}), []);
});

test("local poster paths are stable and match the app's accepted pattern", () => {
  const local = localPosterPath("/abc.jpg");
  assert.equal(local, localPosterPath("/abc.jpg"));
  assert.match(local, /^\/posters\/[a-f0-9]{16}\.webp$/);
  assert.notEqual(local, localPosterPath("/abd.jpg"));
});

test("tmdbFilePath reads TMDB image URLs only", () => {
  assert.equal(tmdbFilePath("https://image.tmdb.org/t/p/w500/8OKmBV5BUFzmozIC3pPWKHy17kx.jpg"), "/8OKmBV5BUFzmozIC3pPWKHy17kx.jpg");
  assert.equal(tmdbFilePath("https://upload.wikimedia.org/x.jpg"), null);
  assert.equal(tmdbFilePath("/posters/abc.jpg"), null);
});

test("planFilm keeps bundled art, prefers the library's TMDB poster, and never repeats it as an alternate", () => {
  const list = ["/a.jpg", "/b.jpg", "/c.jpg", "/d.jpg", "/e.jpg"];
  const kept = planFilm("/posters/0123456789abcdef.jpg", list);
  assert.equal(kept.defaultPath, "/posters/0123456789abcdef.jpg");
  assert.equal(kept.defaultFile, null);
  assert.equal(kept.alternates.length, ALTERNATES);

  const fromLibrary = planFilm("https://image.tmdb.org/t/p/w500/c.jpg", list);
  assert.equal(fromLibrary.defaultFile, "/c.jpg");
  assert.ok(fromLibrary.alternates.every((alternate) => alternate.file !== "/c.jpg"));

  const fromTmdb = planFilm(undefined, list);
  assert.equal(fromTmdb.defaultFile, "/a.jpg");
  assert.deepEqual(fromTmdb.alternates.map((alternate) => alternate.file), ["/b.jpg", "/c.jpg", "/d.jpg"]);

  assert.equal(planFilm("https://upload.wikimedia.org/x.jpg", []).defaultPath, null);
});

test("applyCredits adds cast to the people index and exposes local alternate posters", () => {
  const people = loadModule(path.join(root, "lib", "people.ts"));
  const film = people.LIBRARY.find((entry) => entry.director === "Akira Kurosawa");
  assert.equal(people.hasCreditsLoaded(), false);
  assert.deepEqual([...people.posterVariants(film.key)], []);
  people.applyCredits({
    source: "TMDB",
    films: { [film.key]: { cast: [{ name: "Toshiro Mifune", character: "Lead" }], crew: [{ name: "Fumio Hayasaka", job: "Original Music Composer" }], posters: ["/posters/0123456789abcdef.webp", "https://elsewhere.example/x.jpg"] } },
  });
  assert.equal(people.hasCreditsLoaded(), true);
  assert.equal(people.creditsSource(), "TMDB");
  const mifune = people.getPerson("toshiro-mifune");
  assert.ok(mifune.films.some((entry) => entry.key === film.key && entry.role === "Cast"));
  assert.ok(people.getPerson("fumio-hayasaka").films.some((entry) => entry.role === "Music"));
  assert.ok(people.getPerson("akira-kurosawa"), "directors survive a rebuild");
  assert.deepEqual([...people.posterVariants(film.key)], ["/posters/0123456789abcdef.webp"]);
});
