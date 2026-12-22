// Uploaded cover images live in IndexedDB, which has far more room than
// localStorage (about 5 MB on phones). The saved collection keeps a short
// reference ("idb:<16 hex>") in place of each image; the app swaps the
// references back for the images when it loads, so everything else (screens,
// backups) still sees ordinary data: URLs.
//
// If IndexedDB is unavailable or a write fails, images are saved inline in
// localStorage as before, so nothing is lost.

export const IMAGE_REF = /^idb:[a-f0-9]{16}$/;
export const DATA_URL = /^data:image\/(webp|jpeg|png);base64,/;

export type ImageStore = {
  put(entries: Map<string, string>): Promise<void>;
  get(ids: string[]): Promise<Map<string, string>>;
  keepOnly(ids: Set<string>): Promise<void>;
};

type WithArtwork = { artworkUrl?: string };

// Short, stable id for an image: the first 16 hex digits of its SHA-256.
export async function imageId(dataUrl: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(dataUrl));
  return Array.from(new Uint8Array(digest).slice(0, 8), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

// Collection -> JSON for localStorage, with images moved to the store.
export async function packItems<T extends WithArtwork>(items: T[], store: ImageStore | null): Promise<string> {
  if (!store) return JSON.stringify(items);
  const images = new Map<string, string>();
  const packed: T[] = [];
  for (const item of items) {
    if (item.artworkUrl && DATA_URL.test(item.artworkUrl)) {
      const id = await imageId(item.artworkUrl);
      images.set(id, item.artworkUrl);
      packed.push({ ...item, artworkUrl: `idb:${id}` });
    } else packed.push(item);
  }
  if (!images.size) return JSON.stringify(items);
  try {
    await store.put(images);
    return JSON.stringify(packed);
  } catch {
    return JSON.stringify(items);
  }
}

// Ids referenced by a saved collection (JSON text or parsed array).
export function referencedImages(saved: string | unknown[] | null): Set<string> {
  const ids = new Set<string>();
  if (!saved) return ids;
  const text = typeof saved === "string" ? saved : JSON.stringify(saved);
  for (const match of text.matchAll(/"idb:([a-f0-9]{16})"/g)) ids.add(match[1]);
  return ids;
}

// Parsed saved collection -> the same records with images put back. A
// reference whose image is missing becomes "" (the bundled poster shows).
export async function unpackItems(records: unknown[], store: ImageStore | null): Promise<unknown[]> {
  // Covers only. Photos of copies stay references until they are shown.
  const ids = [...referencedImages(records.map((record) => record && typeof record === "object" ? (record as WithArtwork).artworkUrl : ""))];
  if (!ids.length) return records;
  let images = new Map<string, string>();
  if (store) {
    try {
      images = await store.get(ids);
    } catch {
      // Leave the references unresolved.
    }
  }
  return records.map((record) => {
    if (!record || typeof record !== "object") return record;
    const artworkUrl = (record as WithArtwork).artworkUrl;
    if (typeof artworkUrl !== "string" || !IMAGE_REF.test(artworkUrl)) return record;
    return { ...record, artworkUrl: images.get(artworkUrl.slice(4)) ?? "" };
  });
}

// The browser's IndexedDB, or null where it is missing (old browsers, some
// private modes). One database, one object store keyed by image id.
let storePromise: Promise<ImageStore | null> | null = null;

export function browserImageStore(): Promise<ImageStore | null> {
  if (storePromise) return storePromise;
  storePromise = new Promise<ImageStore | null>((resolve) => {
    if (typeof indexedDB === "undefined") return resolve(null);
    let request: IDBOpenDBRequest;
    try {
      request = indexedDB.open("shelf-images", 1);
    } catch {
      return resolve(null);
    }
    request.onupgradeneeded = () => request.result.createObjectStore("images");
    request.onerror = () => resolve(null);
    request.onblocked = () => resolve(null);
    request.onsuccess = () => {
      const db = request.result;
      // Images already written this session, so a save writes only new ones.
      const written = new Set<string>();
      const run = <R>(mode: IDBTransactionMode, work: (store: IDBObjectStore, done: (value: R) => void) => void) =>
        new Promise<R>((done, fail) => {
          const transaction = db.transaction("images", mode);
          let result: R;
          work(transaction.objectStore("images"), (value) => { result = value; });
          transaction.oncomplete = () => done(result);
          transaction.onerror = () => fail(transaction.error);
          transaction.onabort = () => fail(transaction.error);
        });
      resolve({
        put: async (entries) => {
          const fresh = [...entries].filter(([id]) => !written.has(id));
          if (!fresh.length) return;
          await run<void>("readwrite", (store, done) => {
            for (const [id, dataUrl] of fresh) store.put(dataUrl, id);
            done(undefined);
          });
          for (const [id] of fresh) written.add(id);
        },
        get: (ids) => run<Map<string, string>>("readonly", (store, done) => {
          const found = new Map<string, string>();
          for (const id of ids) {
            const request = store.get(id);
            request.onsuccess = () => { if (typeof request.result === "string") found.set(id, request.result); };
          }
          done(found);
        }),
        keepOnly: (keep) => run<void>("readwrite", (store, done) => {
          const request = store.getAllKeys();
          request.onsuccess = () => {
            for (const key of request.result) {
              if (typeof key === "string" && !keep.has(key)) {
                store.delete(key);
                written.delete(key);
              }
            }
          };
          done(undefined);
        }),
      });
    };
  });
  return storePromise;
}
