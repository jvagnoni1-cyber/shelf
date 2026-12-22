"use client";
// Curated shelves on this device, and keeping them in step with the account.
// Runs after each sync of the collection (lastSynced), so the case details it
// sends are up to date. Works on this device alone until
// supabase/curated-shelves.sql has been run.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import * as cloudApi from "./cloud-client";
import { cleanShelf, isBlank, mergeShelves, newShelfId, restoreShelves, shelfHash, SHELVES_MAX, type CuratedShelf, type ShelfBase, type ShelfFilm } from "./curated-shelves";
import { DEFAULT_BOOKENDS } from "./bookend-settings";

const KEY = "disc-archive:shelves:v1";
const SYNC_KEY = "disc-archive:shelves-sync:v1";
// Where a device's shelves are kept if a different account signs in.
const SWITCH_KEY = "disc-archive:shelves:v1:before-account-switch";

type Status = "local" | "syncing" | "synced" | "error" | "unavailable";
type Stored = { userId: string; base: ShelfBase };

function readStored(): Stored | null {
  try {
    const value = JSON.parse(localStorage.getItem(SYNC_KEY) || "null") as Stored | null;
    return value && typeof value.userId === "string" && value.base && typeof value.base === "object" ? value : null;
  } catch { return null; }
}

export function useCuratedShelves({ hydrated, userId, lastSynced, refreshFilm }: { hydrated: boolean; userId: string; lastSynced: number; refreshFilm: (film: ShelfFilm) => ShelfFilm }) {
  const [all, setAll] = useState<CuratedShelf[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [status, setStatus] = useState<Status>("local");
  const [message, setMessage] = useState("");
  const latest = useRef({ all, refreshFilm, userId });
  useEffect(() => { latest.current = { all, refreshFilm, userId }; });

  /* eslint-disable react-hooks/set-state-in-effect -- saved shelves are read once, after the first render matches the server's */
  useEffect(() => {
    if (!hydrated) return;
    const raw = localStorage.getItem(KEY);
    try {
      const saved: unknown = JSON.parse(raw || "[]");
      if (!Array.isArray(saved)) throw new Error("Unreadable shelves");
      setAll(saved.map(cleanShelf).filter((shelf): shelf is CuratedShelf => Boolean(shelf)));
    } catch {
      try { if (raw) localStorage.setItem(`${KEY}:unreadable`, raw); } catch { /* Best effort. */ }
    }
    setLoaded(true);
  }, [hydrated]);
  useEffect(() => {
    if (!loaded) return;
    try { localStorage.setItem(KEY, JSON.stringify(all)); } catch { setMessage("Your shelves could not be saved on this device. Download a backup before closing the app."); }
  }, [loaded, all]);
  /* eslint-enable react-hooks/set-state-in-effect */

  const running = useRef<Promise<boolean> | null>(null);
  const run = useCallback(async (me: string): Promise<boolean> => {
    // A sync asked for by a page starts before this hook has noted the change
    // that page just made; wait for it.
    await Promise.resolve();
    setStatus("syncing");
    try {
      let stored = readStored();
      let local = latest.current.all;
      const before = local;
      if (stored && stored.userId !== me) {
        try { localStorage.setItem(SWITCH_KEY, JSON.stringify(local)); } catch { /* Best effort. */ }
        local = [];
        stored = null;
      }
      const rows = await cloudApi.fetchMyShelves(me);
      if (rows === "unavailable") { setStatus("unavailable"); return false; }
      const fresh = local.map((shelf) => ({ ...shelf, films: shelf.films.map(latest.current.refreshFilm) }));
      const merged = mergeShelves(fresh, rows, stored?.base ?? {});
      const renamed = new Map<string, string>();
      for (const shelf of merged.sends) {
        const at = await cloudApi.saveShelf(shelf);
        if (at) merged.base[shelf.id] = { hash: shelfHash(shelf), at };
        // The id belongs to another account (a backup restored into a second
        // account): it goes up as a new shelf next time.
        else renamed.set(shelf.id, newShelfId());
      }
      if (latest.current.userId !== me) return false;
      const settled = merged.shelves.map((shelf) => renamed.has(shelf.id) ? { ...shelf, id: renamed.get(shelf.id) as string } : shelf);
      // Changed while we waited: keep the changes here; the next sync merges.
      const untouched = latest.current.all === before;
      if (untouched && (merged.pulled || renamed.size || local !== before)) setAll(settled);
      try { if (untouched || stored) localStorage.setItem(SYNC_KEY, JSON.stringify({ userId: me, base: untouched ? merged.base : { ...stored?.base, ...Object.fromEntries(merged.sends.flatMap((shelf) => merged.base[shelf.id] ? [[shelf.id, merged.base[shelf.id]]] : [])) } })); } catch { /* Sync works again next time. */ }
      setStatus("synced");
      setMessage("");
      return untouched && !renamed.size;
    } catch (error) {
      setStatus("error");
      setMessage(cloudApi.friendlyError(error));
      return false;
    }
  }, []);
  const sync = useCallback(async () => {
    const me = latest.current.userId;
    if (!me) return false;
    // One at a time; a call during a sync gets one of its own afterwards.
    while (running.current) await running.current;
    const turn = run(me);
    running.current = turn;
    try { return await turn; } finally { running.current = null; }
  }, [run]);

  const chosen = useMemo(() => all.map((shelf) => `${shelf.id}:${isBlank(shelf) ? "" : shelfHash(shelf)}`).join(), [all]);
  useEffect(() => {
    if (!loaded || !userId || !lastSynced) return;
    const timer = window.setTimeout(() => { void sync(); }, 1500);
    return () => window.clearTimeout(timer);
  }, [loaded, userId, lastSynced, chosen, sync]);

  const shelves = useMemo(() => all.filter((shelf) => !shelf.deleted).sort((a, b) => b.madeAt - a.madeAt), [all]);
  return {
    loaded,
    shelves: useMemo(() => shelves.filter((shelf) => !isBlank(shelf)), [shelves]),
    find: (id: string) => shelves.find((shelf) => shelf.id === id),
    status: userId ? status : "local" as Status,
    message,
    sync,
    /** A new shelf's id, or "" when there are already too many. */
    create: (start: Partial<CuratedShelf> = {}) => {
      const blank = shelves.find(isBlank);
      if (blank) return blank.id;
      if (shelves.length >= SHELVES_MAX) return "";
      const id = newShelfId();
      setAll((current) => [...current, { title: "", description: "", films: [], theme: "den", design: "cinematic", bookends: DEFAULT_BOOKENDS, visibility: "private", madeAt: Date.now(), ...start, id }]);
      return id;
    },
    change: (id: string, patch: Partial<Omit<CuratedShelf, "id">> | ((shelf: CuratedShelf) => Partial<CuratedShelf>)) => setAll((current) => current.map((shelf) => shelf.id === id ? cleanShelf({ ...shelf, ...(typeof patch === "function" ? patch(shelf) : patch) }) ?? shelf : shelf)),
    remove: (id: string) => setAll((current) => current.map((shelf) => shelf.id === id ? { ...shelf, title: "", description: "", films: [], visibility: "private" as const, deleted: true } : shelf)),
    restore: (saved: unknown) => { const result = restoreShelves(latest.current.all, saved); setAll(result.shelves); return result.added; },
  };
}
export type CuratedShelves = ReturnType<typeof useCuratedShelves>;
