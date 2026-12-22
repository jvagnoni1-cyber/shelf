"use client";
// The signed-in account and the sync between this device and it.
import type { User } from "@supabase/supabase-js";
import { useCallback, useEffect, useRef, useState } from "react";
import * as cloudApi from "./cloud-client";
import { casesAreOld, EMPTY_BASE, mergeEditions, mergeState, rowHash, stateHash, type StateRow, type SyncBase } from "./cloud-sync";
import type { DiscItem } from "./shelf-types";

export const SYNC_KEY = "disc-archive:sync:v1";
// Where a device's collection is kept if a different account signs in.
export const SWITCH_BACKUP_KEY = "disc-archive:items:v1:before-account-switch";

type Stored = { userId: string; base: SyncBase };
function readStored(): Stored | null {
  try {
    const value = JSON.parse(localStorage.getItem(SYNC_KEY) || "null");
    if (value && typeof value.userId === "string" && value.base && typeof value.base.editions === "object") return value;
  } catch { /* Start fresh. */ }
  return null;
}
function writeStored(stored: Stored) {
  try { localStorage.setItem(SYNC_KEY, JSON.stringify(stored)); } catch { /* Sync works again next time. */ }
}

/** Whether this device has been signed in to an account. Someone offline, or
 * signed out for now, still has theirs. */
function deviceHasAccount() {
  return Boolean(readStored());
}

export type SyncStatus = "off" | "syncing" | "synced" | "error";

export function useCloudAccount({ hydrated, items, setItems, state, applyState, worth }: {
  hydrated: boolean;
  items: DiscItem[];
  setItems: (items: DiscItem[]) => void;
  state: StateRow;
  applyState: (state: StateRow) => void;
  worth: number;
}) {
  const configured = cloudApi.cloudConfigured;
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<cloudApi.Profile | null>(null);
  const [status, setStatus] = useState<SyncStatus>("off");
  const [message, setMessage] = useState("");
  const [lastSynced, setLastSynced] = useState(0);
  // Opened from a password-reset email: ask for the new password.
  const [recovering, setRecovering] = useState(false);
  const [linkMessage, setLinkMessage] = useState("");
  const itemsRef = useRef(items);
  const stateRef = useRef(state);
  const worthRef = useRef(worth);
  useEffect(() => { itemsRef.current = items; stateRef.current = state; worthRef.current = worth; });
  const running = useRef<Promise<void> | null>(null);
  const again = useRef(false);
  // What the last sync left on the device; a change from this is sent up.
  const synced = useRef<{ items: DiscItem[] | null; state: string }>({ items: null, state: "" });

  // Follow the session.
  useEffect(() => {
    if (!configured) return;
    let stop: (() => void) | undefined;
    let live = true;
    void cloudApi.currentUser().then((current) => { if (live) setUser(current); }).catch(() => undefined);
    void cloudApi.onAuthChange((next) => { if (live) setUser(next); }).then((unsubscribe) => { stop = unsubscribe; });
    void cloudApi.takeAuthFromUrl().then((taken) => {
      if (!live || !taken) return;
      if (taken.kind === "error") setLinkMessage(taken.message);
      else {
        if (taken.kind === "recovery") setRecovering(true);
        void cloudApi.currentUser().then((current) => { if (live) setUser(current); });
      }
    }).catch((problem) => { if (live) setLinkMessage(cloudApi.friendlyError(problem)); });
    return () => { live = false; stop?.(); };
  }, [configured]);

  const runSync = useCallback(async (me: User) => {
    setStatus("syncing");
    try {
      let stored = readStored();
      let localItems = itemsRef.current;
      if (stored && stored.userId !== me.id) {
        // A different account on this device: keep the old collection aside
        // and show this account's own.
        try { localStorage.setItem(SWITCH_BACKUP_KEY, JSON.stringify(localItems)); } catch { /* Best effort. */ }
        localItems = [];
        stored = null;
      }
      const base = stored?.base ?? EMPTY_BASE;
      const [remoteEditions, remoteState, remoteProfile] = await Promise.all([cloudApi.fetchMyEditions(me.id), cloudApi.fetchMyState(me.id), cloudApi.getProfile(me.id)]);
      const snapshot = itemsRef.current;
      const merged = mergeEditions(localItems, remoteEditions, base.editions);
      const nextBase: SyncBase = { editions: { ...merged.base }, state: base.state };
      if (merged.upserts.length) {
        const answers = await cloudApi.upsertEditions(merged.upserts);
        const sent = new Map(merged.upserts.map((row) => [row.id, row]));
        for (const answer of answers) {
          const row = sent.get(answer.id);
          if (row && !row.deleted) nextBase.editions[answer.id] = { hash: rowHash(row), at: answer.updated_at };
          else delete nextBase.editions[answer.id];
        }
      }
      // Apply pulled changes unless the collection changed while we waited
      // (then the next sync merges again).
      const changedLocally = itemsRef.current !== snapshot;
      let deviceItems = snapshot;
      if (!changedLocally && (merged.pulled || localItems !== snapshot)) {
        deviceItems = merged.items;
        setItems(merged.items);
      } else if (changedLocally) again.current = true;

      const localState = stateRef.current;
      let deviceState = stateHash(localState);
      const action = mergeState(localState, remoteState, base.state);
      if (action === "push" || casesAreOld(localState, remoteState)) nextBase.state = { hash: stateHash(localState), at: await cloudApi.upsertState(localState) };
      else if (action === "pull" && remoteState) {
        const { updated_at, ...pulled } = remoteState;
        deviceState = stateHash(pulled);
        applyState(pulled);
        nextBase.state = { hash: stateHash(pulled), at: updated_at };
      } else if (remoteState) nextBase.state = { hash: stateHash(remoteState), at: remoteState.updated_at };

      let nextProfile = remoteProfile;
      if (nextProfile?.show_worth && Math.round((nextProfile.worth ?? -1) * 100) !== Math.round(worthRef.current * 100)) {
        nextProfile = await cloudApi.updateProfile(me.id, { worth: Math.round(worthRef.current * 100) / 100 });
      }
      setProfile(nextProfile);
      writeStored({ userId: me.id, base: nextBase });
      synced.current = { items: deviceItems, state: deviceState };
      setStatus("synced");
      setMessage("");
      setLastSynced(Date.now());
    } catch (error) {
      setStatus("error");
      setMessage(cloudApi.friendlyError(error));
    }
  }, [applyState, setItems]);

  const syncNow = useCallback(() => {
    if (!user) return Promise.resolve();
    if (running.current) { again.current = true; return running.current; }
    const run = (async () => {
      do { again.current = false; await runSync(user); } while (again.current);
    })().finally(() => { running.current = null; });
    running.current = run;
    return run;
  }, [runSync, user]);

  // Sync on sign-in and when the app comes back into view.
  useEffect(() => {
    if (!hydrated || !user) return;
    void syncNow();
    const onVisible = () => { if (document.visibilityState === "visible") void syncNow(); };
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("online", onVisible);
    return () => { document.removeEventListener("visibilitychange", onVisible); window.removeEventListener("online", onVisible); };
  }, [hydrated, user, syncNow]);

  // A few seconds after a change here, send it up.
  const stateKey = stateHash(state);
  useEffect(() => {
    if (!hydrated || !user) return;
    if (items === synced.current.items && stateKey === synced.current.state) return;
    const timer = window.setTimeout(() => { void syncNow(); }, 3000);
    return () => window.clearTimeout(timer);
  }, [hydrated, user, items, stateKey, syncNow]);

  const signIn = useCallback(async (email: string, password: string) => { setUser(await cloudApi.signIn(email, password)); }, []);
  const signUp = useCallback(async (email: string, password: string, username: string, displayName: string) => {
    if (!(await cloudApi.usernameAvailable(username))) throw new Error("That username is taken. Try another.");
    const result = await cloudApi.signUp(email, password, username, displayName);
    if (!result.confirmEmail) setUser(result.user);
    return result;
  }, []);
  const requestReset = useCallback(async (email: string) => { await cloudApi.sendPasswordReset(email); }, []);
  const choosePassword = useCallback(async (password: string) => {
    setUser(await cloudApi.setNewPassword(password));
    setRecovering(false);
  }, []);
  const signOut = useCallback(async () => {
    await cloudApi.signOut();
    setUser(null);
    setProfile(null);
    setStatus("off");
  }, []);
  const saveProfile = useCallback(async (patch: Parameters<typeof cloudApi.updateProfile>[1]) => {
    if (!user) return;
    if (patch.show_worth) patch = { ...patch, worth: Math.round(worthRef.current * 100) / 100 };
    if (patch.show_worth === false) patch = { ...patch, worth: null };
    setProfile(await cloudApi.updateProfile(user.id, patch));
  }, [user]);

  // Nothing is limited where accounts aren't set up.
  const known = !configured || Boolean(user) || (hydrated && deviceHasAccount());
  return { configured, known, user, profile, status, message, lastSynced, syncNow, signIn, signUp, signOut, saveProfile, recovering, linkMessage, requestReset, choosePassword };
}
export type CloudAccount = ReturnType<typeof useCloudAccount>;
