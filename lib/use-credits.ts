"use client";

import { useEffect, useState } from "react";
import { hasCreditsLoaded, loadCredits } from "./people";

// True once cast, crew and alternate posters have loaded. Pages render with
// directors only until then.
export function useCredits() {
  const [loaded, setLoaded] = useState(hasCreditsLoaded);
  useEffect(() => {
    if (loaded) return;
    let live = true;
    void loadCredits().then(() => {
      if (live) setLoaded(hasCreditsLoaded());
    });
    return () => {
      live = false;
    };
  }, [loaded]);
  return loaded;
}
