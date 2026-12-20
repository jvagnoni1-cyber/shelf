"use client";

import { useEffect, useState } from "react";
import { hasFilmCredits, hasPersonCredits, loadFilmCredits, loadPersonCredits } from "./people";

// True once a credits shard has loaded, or failed to (offline), so pages stop
// showing "Loading" and keep what they already have. Pages render with
// directors only until then, and re-render when it arrives.
function useShard(id: string, has: (id: string) => boolean, load: (id: string) => Promise<void>) {
  const [settledId, setSettledId] = useState("");
  const ready = has(id);
  useEffect(() => {
    if (ready) return;
    let live = true;
    void load(id).then(() => {
      if (live) setSettledId(id);
    });
    return () => {
      live = false;
    };
  }, [id, ready, load]);
  return ready || settledId === id;
}

export function useFilmCredits(key: string) {
  return useShard(key, hasFilmCredits, loadFilmCredits);
}

export function usePersonCredits(slug: string) {
  return useShard(slug, hasPersonCredits, loadPersonCredits);
}
