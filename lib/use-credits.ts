"use client";

import { useEffect, useState } from "react";
import { hasFilmCredits, hasPersonCredits, loadFilmCredits, loadPersonCredits } from "./people";

// True once a credits shard has loaded. Pages render with directors only
// until then, and re-render when it arrives.
function useShard(id: string, has: (id: string) => boolean, load: (id: string) => Promise<void>) {
  const [loadedId, setLoadedId] = useState(() => (has(id) ? id : ""));
  useEffect(() => {
    if (has(id)) {
      setLoadedId(id);
      return;
    }
    let live = true;
    void load(id).then(() => {
      if (live && has(id)) setLoadedId(id);
    });
    return () => {
      live = false;
    };
  }, [id, has, load]);
  return loadedId === id;
}

export function useFilmCredits(key: string) {
  return useShard(key, hasFilmCredits, loadFilmCredits);
}

export function usePersonCredits(slug: string) {
  return useShard(slug, hasPersonCredits, loadPersonCredits);
}
