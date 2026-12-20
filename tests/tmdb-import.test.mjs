import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { loadModule, pickMatch, summariseCredits, createClient, main, normaliseForMatch } from "../scripts/import-tmdb.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const library = loadModule(path.join(root, "app", "film-library.ts"));
const { filmKey } = loadModule(path.join(root, "lib", "film-keys.ts"));

test("catalogue loads and keys are stable", () => {
  assert.ok(library.FILM_LIBRARY.length > 2000);
  assert.equal(filmKey("The Limey", 1999), "the limey::1999");
  assert.equal(filmKey("Léon: The Professional", 1994), "leon the professional::1994");
});

test("pickMatch requires an exact title and a year within one", () => {
  const results = [
    { id: 1, title: "Rounders Two", release_date: "1998-09-11", popularity: 99 },
    { id: 2, title: "Rounders", release_date: "1998-09-11", popularity: 5 },
    { id: 3, title: "Rounders", release_date: "2010-01-01", popularity: 50 },
  ];
  assert.equal(pickMatch(results, "Rounders", 1998).id, 2);
  assert.equal(pickMatch(results, "Rounders", 1980), null);
  assert.equal(pickMatch([{ id: 9, title: "Ghost Dog", release_date: "" }], "Ghost Dog", 1999), null);
});

test("pickMatch prefers the closest year, then popularity", () => {
  const results = [
    { id: 10, title: "Heat", release_date: "1995-12-15", popularity: 80 },
    { id: 11, title: "Heat", release_date: "1994-01-01", popularity: 500 },
  ];
  assert.equal(pickMatch(results, "Heat", 1995).id, 10);
});

test("normaliseForMatch ignores accents and punctuation", () => {
  assert.equal(normaliseForMatch("Amélie!"), "amelie");
});

test("summariseCredits keeps billed cast in order and only the crew jobs we use", () => {
  const raw = {
    cast: [
      { id: 2, name: "B", character: "Two", order: 1 },
      { id: 1, name: "A", character: "One", order: 0 },
      { id: 3, name: "", character: "Nobody", order: 2 },
    ],
    crew: [
      { id: 7, name: "Director Name", job: "Director", department: "Directing" },
      { id: 8, name: "Gaffer", job: "Gaffer", department: "Lighting" },
      { id: 9, name: "Producer Name", job: "Executive Producer", department: "Production" },
    ],
  };
  const summary = summariseCredits(raw);
  assert.deepEqual(summary.cast.map((member) => member.name), ["A", "B"]);
  assert.deepEqual(summary.crew.map((member) => member.job), ["Director", "Executive Producer"]);
});

test("createClient sends v3 keys in the query and retries after a 429", async () => {
  const calls = [];
  const waits = [];
  const responses = [
    { status: 429, ok: false, headers: new Map([["retry-after", "1"]]) },
    { status: 200, ok: true, headers: new Map(), json: async () => ({ results: [] }) },
  ];
  const client = createClient({
    apiKey: "abc123",
    sleep: async (ms) => waits.push(ms),
    fetchImpl: async (url, options) => {
      calls.push({ url: String(url), options });
      const next = responses.shift();
      return { ...next, headers: { get: (name) => next.headers.get(name) ?? null } };
    },
  });
  const body = await client.get("/search/movie", { query: "Heat" });
  assert.deepEqual(body, { results: [] });
  assert.equal(calls.length, 2);
  assert.match(calls[0].url, /api_key=abc123/);
  assert.ok(waits.includes(1000));
});

test("createClient uses a v4 read token in the header, not the URL", async () => {
  let seen;
  const client = createClient({
    apiKey: "eyJhbGciOi.test",
    sleep: async () => {},
    fetchImpl: async (url, options) => {
      seen = { url: String(url), options };
      return { ok: true, status: 200, headers: { get: () => null }, json: async () => ({}) };
    },
  });
  await client.get("/movie/1/credits");
  assert.equal(seen.options.headers.authorization, "Bearer eyJhbGciOi.test");
  assert.doesNotMatch(seen.url, /api_key/);
});

test("main imports matches, lists the rest as unmatched, and keys match the app", async () => {
  const films = [
    { title: "Heat", year: 1995, director: "Michael Mann", genre: "Crime" },
    { title: "Nowhere Film", year: 2001, director: "Nobody", genre: "Drama" },
  ];
  const client = {
    async get(pathname) {
      if (pathname === "/search/movie") {
        return { results: [{ id: 949, title: "Heat", release_date: "1995-12-15", popularity: 10 }] };
      }
      return {
        cast: [{ id: 1, name: "Al Pacino", character: "Vincent Hanna", order: 0 }],
        crew: [{ id: 2, name: "Michael Mann", job: "Director", department: "Directing" }],
      };
    },
  };
  const credits = { source: null, films: {} };
  const result = await main([], { client, library: films, credits });
  assert.equal(result.imported, 1);
  assert.equal(result.unmatched.length, 1);
  assert.equal(result.unmatched[0].title, "Nowhere Film");
  assert.ok(credits.films[filmKey("Heat", 1995)], "credits are keyed with the app's filmKey");
  assert.equal(credits.films[filmKey("Heat", 1995)].tmdbId, 949);
});

test("pickMatch ignores a leading article and reads ½ as 1/2", () => {
  assert.equal(pickMatch([{ id: 5, title: "Mirror", release_date: "1975-03-07" }], "The Mirror", 1975).id, 5);
  assert.equal(pickMatch([{ id: 6, title: "The Life of Oharu", release_date: "1952-04-03" }], "Life of Oharu", 1952).id, 6);
  assert.equal(pickMatch([{ id: 7, title: "8½", release_date: "1963-02-14" }], "8 1/2", 1963).id, 7);
  assert.equal(pickMatch([{ id: 8, title: "Mirrors", release_date: "1975-01-01" }], "The Mirror", 1975), null);
});

test("search queries drop bracketed titles and edition suffixes", async () => {
  const { searchQueries, pickMatch } = await import("../scripts/import-tmdb.mjs");
  assert.ok(searchQueries("The Hunt (Jagten)").includes("The Hunt"));
  assert.ok(searchQueries("Blade Runner: The Final Cut").includes("Blade Runner"));
  assert.ok(searchQueries("Three Colours: Blue").includes("Three Colors: Blue"));
  const results = [{ id: 1, title: "Dungeons & Dragons: Honor Among Thieves", release_date: "2023-03-23" }];
  assert.equal(pickMatch(results, "Dungeons & Dragons: Honour Among Thieves", 2023)?.id, 1);
});
