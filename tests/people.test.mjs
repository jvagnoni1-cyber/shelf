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
  assert.ok(kurosawa.films.every((film) => film.roles[0] === "Director"));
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

test("a person has each film once, with all their roles on it", () => {
  const film = people.LIBRARY.find((entry) => entry.title === "Yojimbo") ?? people.LIBRARY.find((entry) => entry.director === "Akira Kurosawa");
  people.applyCredits({
    source: "test",
    films: {
      [film.key]: {
        cast: [{ name: "Akira Kurosawa", character: "Cameo" }],
        crew: [
          { name: "Akira Kurosawa", job: "Director" },
          { name: "Akira Kurosawa", job: "Screenplay" },
          { name: "Akira Kurosawa", job: "Story" },
          { name: "Akira Kurosawa", job: "Producer" },
          { name: "Akira Kurosawa", job: "Executive Producer" },
          { name: "Ryuzo Kikushima", job: "Screenplay" },
        ],
      },
    },
  });
  const kurosawa = people.getPerson(slugify("Akira Kurosawa"));
  const entries = kurosawa.films.filter((entry) => entry.key === film.key);
  assert.equal(entries.length, 1);
  assert.deepEqual([...entries[0].roles], ["Director", "Writer", "Producer", "Cast"]);
  assert.equal(entries[0].character, "Cameo");
  const producers = people.filmPeople(film.key).crew.filter((member) => member.slug === slugify("Akira Kurosawa") && member.role === "Producer");
  assert.equal(producers.length, 1);
  assert.equal(producers[0].job, "Producer, Executive Producer");
});

test("films listed twice are merged, and saved data under the old name follows", async () => {
  const keys = loadModule(path.join(root, "lib", "film-keys.ts"));
  const titles = people.LIBRARY.map((film) => film.key);
  assert.ok(titles.includes("kill bill vol 2::2004"));
  assert.ok(!titles.includes("kill bill volume 2::2004"));
  assert.equal(new Set(titles).size, titles.length, "no film key appears twice");
  assert.equal(keys.filmKey("Kill Bill: Volume 2", 2004), "kill bill vol 2::2004");
  assert.equal(keys.filmKey("The Hunt (Jagten)", 2012), "the hunt::2012");
  const ratings = keys.canonicalKeyMap({ "the lorax::2012": 4, "dr strangelove::1964": 5, "dr strangelove or how i learned to stop worrying and love the bomb::1964": 3 });
  assert.deepEqual({ ...ratings }, { "dr strangelove or how i learned to stop worrying and love the bomb::1964": 3, "dr seuss the lorax::2012": 4 });
  assert.deepEqual([...keys.canonicalKeyList(["life of brian::1979", "monty pythons life of brian::1979", "roma::2018"])], ["monty pythons life of brian::1979", "roma::2018"]);
});
