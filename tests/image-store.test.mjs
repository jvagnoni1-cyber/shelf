import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { loadModule } from "../scripts/import-tmdb.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const images = loadModule(path.join(root, "lib", "image-store.ts"));

// Records made inside the module sandbox have its prototypes; compare as data.
const plain = (value) => JSON.parse(JSON.stringify(value));

function memoryStore({ failPut = false } = {}) {
  const data = new Map();
  return {
    data,
    async put(entries) { if (failPut) throw new Error("quota"); for (const [id, value] of entries) data.set(id, value); },
    async get(ids) { return new Map(ids.filter((id) => data.has(id)).map((id) => [id, data.get(id)])); },
    async keepOnly(keep) { for (const id of [...data.keys()]) if (!keep.has(id)) data.delete(id); },
  };
}

const picture = "data:image/webp;base64,UklGRhIAAABXRUJQVlA4TAYAAAAvAAAAAAfQ";
const items = [{ id: "a", title: "Mine", artworkUrl: picture }, { id: "b", title: "Library", artworkUrl: "/posters/0123456789abcdef.webp" }];

test("uploaded images are stored separately and come back on load", async () => {
  const store = memoryStore();
  const saved = await images.packItems(items, store);
  assert.ok(!saved.includes("data:image"), "localStorage copy holds no image data");
  const parsed = JSON.parse(saved);
  assert.match(parsed[0].artworkUrl, images.IMAGE_REF);
  assert.equal(parsed[1].artworkUrl, "/posters/0123456789abcdef.webp");
  assert.equal(store.data.size, 1);
  assert.deepEqual(plain(await images.unpackItems(parsed, store)), items);
});

test("the same picture is stored once, under a stable id", async () => {
  const store = memoryStore();
  await images.packItems([...items, { id: "c", title: "Copy", artworkUrl: picture }], store);
  assert.equal(store.data.size, 1);
  assert.equal(await images.imageId(picture), await images.imageId(picture));
});

test("without a store, or when it fails, images stay inline", async () => {
  assert.equal(await images.packItems(items, null), JSON.stringify(items));
  assert.equal(await images.packItems(items, memoryStore({ failPut: true })), JSON.stringify(items));
});

test("a missing image falls back to no artwork; other records are untouched", async () => {
  const restored = await images.unpackItems([{ id: "a", artworkUrl: "idb:0000000000000000" }, { id: "b", artworkUrl: "" }, null], memoryStore());
  assert.deepEqual(plain(restored), [{ id: "a", artworkUrl: "" }, { id: "b", artworkUrl: "" }, null]);
});

test("references are found in saved text or records", () => {
  assert.deepEqual([...images.referencedImages('[{"artworkUrl":"idb:00112233445566ff"}]')], ["00112233445566ff"]);
  assert.equal(images.referencedImages(null).size, 0);
});
