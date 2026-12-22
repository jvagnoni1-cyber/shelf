"use client";
// Photos of copies. An item keeps only references; the pictures are read from
// the image store when they are shown, so a big collection stays light.
import { useEffect, useState } from "react";
import { browserImageStore, DATA_URL, imageId, IMAGE_REF } from "./image-store";

// Written this session: never tidied away before the item that uses them has
// been saved.
export const freshPhotos = new Set<string>();

/** Puts new pictures in the store and returns references to them. Without a
 * store the pictures themselves come back, to be saved with the item. */
export async function storePhotos(photos: string[]): Promise<string[]> {
  const store = await browserImageStore();
  if (!store) return photos;
  const entries = new Map<string, string>();
  const refs: string[] = [];
  for (const photo of photos) {
    if (!DATA_URL.test(photo)) { refs.push(photo); continue; }
    const id = await imageId(photo);
    entries.set(id, photo);
    freshPhotos.add(id);
    refs.push(`idb:${id}`);
  }
  try { if (entries.size) await store.put(entries); } catch { return photos; }
  return refs;
}

/** Pictures by reference; a missing one is left out. */
export async function loadPhotos(refs: string[]): Promise<Map<string, string>> {
  const found = new Map(refs.filter((ref) => DATA_URL.test(ref)).map((ref) => [ref, ref]));
  const ids = refs.filter((ref) => IMAGE_REF.test(ref)).map((ref) => ref.slice(4));
  const store = ids.length ? await browserImageStore() : null;
  if (store) for (const [id, picture] of await store.get(ids).catch(() => new Map<string, string>())) found.set(`idb:${id}`, picture);
  return found;
}

export function usePhotos(refs: string[] | undefined) {
  const key = (refs ?? []).join("|");
  const [loaded, setLoaded] = useState<{ key: string; pictures: Map<string, string> }>({ key: "", pictures: new Map() });
  useEffect(() => {
    if (!key) return;
    let live = true;
    void loadPhotos(key.split("|")).then((pictures) => { if (live) setLoaded({ key, pictures }); });
    return () => { live = false; };
  }, [key]);
  return (refs ?? []).flatMap((ref) => loaded.pictures.has(ref) ? [{ ref, src: loaded.pictures.get(ref) as string }] : []);
}
