import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { loadModule } from "../scripts/import-tmdb.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const people = loadModule(path.join(root, "lib", "people.ts"));
const { slugify } = loadModule(path.join(root, "lib", "film-keys.ts"));

test("splitDirectors handles joint credits", () => {
  assert.deepEqual([...people.splitDirectors("Joel and Ethan Coen")], ["Joel Coen", "Ethan Coen"]);
  assert.deepEqual([...people.splitDirectors("Josh and Benny Safdie")], ["Josh Safdie", "Benny Safdie"]);
  assert.deepEqual([...people.splitDirectors("Tamara Kotevska and Ljubomir Stefanov")], ["Tamara Kotevska", "Ljubomir Stefanov"]);
  assert.deepEqual([...people.splitDirectors("Ridley Scott")], ["Ridley Scott"]);
});

test("directors are indexed as people with their films", () => {
  const kurosawa = people.getPerson(slugify("Akira Kurosawa"));
  assert.ok(kurosawa, "Akira Kurosawa is indexed");
  assert.ok(kurosawa.films.length >= 4);
  assert.ok(kurosawa.films.every((film) => film.role === "Director"));
  for (let index = 1; index < kurosawa.films.length; index += 1) {
    assert.ok((kurosawa.films[index - 1].year ?? 0) >= (kurosawa.films[index].year ?? 0), "sorted newest first");
  }
});

test("a joint director appears under each name", () => {
  assert.ok(people.getPerson(slugify("Joel Coen")));
  assert.ok(people.getPerson(slugify("Ethan Coen")));
});

test("similarFilms puts the same director first and never returns the film itself", () => {
  const film = people.LIBRARY.find((entry) => entry.director === "Akira Kurosawa");
  const similar = people.similarFilms(film.key, 6);
  assert.ok(similar.length > 0);
  assert.ok(similar.every((entry) => entry.key !== film.key));
  assert.equal(similar[0].director, "Akira Kurosawa");
});

test("filmPeople returns the directors with links even before credits are imported", () => {
  const film = people.LIBRARY.find((entry) => entry.director === "Akira Kurosawa");
  const details = people.filmPeople(film.key);
  assert.equal(details.directors[0].slug, slugify("Akira Kurosawa"));
  assert.equal(details.cast.length, 0);
});
