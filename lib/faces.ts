// Directors' portraits, bundled with Shelf in small shards
// (scripts/bundle-faces.mjs), so a page fetches only the ones it shows.
import { useEffect, useState } from "react";
import { shardOf } from "./credit-shards";

const shards = new Map<string, Promise<Record<string, string>>>();

function loadShard(shard: string) {
  let request = shards.get(shard);
  if (!request) {
    request = fetch(`/data/faces/${shard}.json`).then((response) => {
      if (response.ok) return response.json() as Promise<Record<string, string>>;
      if (response.status === 404) return {}; // nobody in this shard has a portrait
      throw new Error(`faces ${response.status}`);
    }).catch(() => { shards.delete(shard); return {}; });
    shards.set(shard, request);
  }
  return request;
}

/** Portraits by directorKey(); people without one are simply missing. */
export function useFaces(keys: string[]) {
  const id = keys.join(",");
  const [faces, setFaces] = useState<Record<string, string>>({});
  useEffect(() => {
    let live = true;
    void Promise.all(id.split(",").filter(Boolean).map(async (key) => [key, (await loadShard(shardOf(key)))[key]] as const)).then((entries) => {
      if (live) setFaces(Object.fromEntries(entries.filter(([, face]) => face).map(([key, face]) => [key, `data:image/webp;base64,${face}`])));
    });
    return () => { live = false; };
  }, [id]);
  return faces;
}
