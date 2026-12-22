"use client";
// Network calls for accounts, sync and following (Supabase). The library is
// loaded only when accounts are used, so the first page stays light.
import { cleanShelf, toShelfRow, type CuratedShelf, type RemoteShelfRow } from "./curated-shelves";
import type { SupabaseClient, User } from "@supabase/supabase-js";
import { SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL } from "./cloud-config";
import type { EditionRow, RemoteEditionRow, RemoteStateRow, StateRow } from "./cloud-sync";

export const cloudConfigured = Boolean(SUPABASE_URL && SUPABASE_PUBLISHABLE_KEY);

let clientPromise: Promise<SupabaseClient> | null = null;
export function cloud(): Promise<SupabaseClient> {
  if (!cloudConfigured) return Promise.reject(new Error("Accounts are not set up yet."));
  clientPromise ??= import("@supabase/supabase-js").then(({ createClient }) => createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false, storageKey: "shelf-auth" },
  }));
  return clientPromise;
}

export type Profile = { id: string; username: string; display_name: string; show_worth: boolean; worth: number | null; created_at: string };
export type PublicEdition = Omit<EditionRow, "price" | "worth" | "condition" | "grade" | "copy_details" | "source" | "bought_on" | "notes" | "deleted"> & { user_id: string };
export type PublicState = { user_id: string; shelf: string[]; ratings: Record<string, number>; shelf_theme: string; bookends: Record<string, unknown> };
export type FeedEntry = { edition: PublicEdition; profile: Profile };

const PROFILE_COLUMNS = "id, username, display_name, show_worth, worth, created_at";

// Plain-English versions of the errors people are likely to meet.
export function friendlyError(error: unknown): string {
  const message = error instanceof Error ? error.message : typeof error === "object" && error && "message" in error ? String((error as { message: unknown }).message) : String(error);
  if (/invalid login credentials/i.test(message)) return "That email and password don't match an account.";
  if (/already registered|already exists/i.test(message)) return "There is already an account with that email. Sign in instead.";
  if (/email not confirmed/i.test(message)) return "Confirm your email first: open the link we sent you.";
  if (/password should be at least|weak password/i.test(message)) return "Choose a longer password (at least 8 characters).";
  if (/database error saving new user/i.test(message)) return "That username was just taken. Try another.";
  if (/rate limit|too many/i.test(message)) return "Too many tries. Wait a minute and try again.";
  if (/failed to fetch|network|load failed/i.test(message)) return "Can't reach Shelf's server. Check your connection.";
  return message || "Something went wrong.";
}

async function must<R extends { data: unknown; error: unknown }>(promise: PromiseLike<R>): Promise<R["data"]> {
  const { data, error } = await promise;
  if (error) throw error instanceof Error ? error : new Error(friendlyError(error));
  return data;
}

export async function currentUser(): Promise<User | null> {
  const client = await cloud();
  const { data } = await client.auth.getSession();
  return data.session?.user ?? null;
}
export async function onAuthChange(callback: (user: User | null) => void) {
  const client = await cloud();
  const { data } = client.auth.onAuthStateChange((_event, session) => callback(session?.user ?? null));
  return () => data.subscription.unsubscribe();
}
export async function usernameAvailable(name: string) {
  const client = await cloud();
  return Boolean(await must(client.rpc("username_available", { name })));
}
export async function signUp(email: string, password: string, username: string, displayName: string) {
  const client = await cloud();
  // The confirmation email links back to this address (not a stale one).
  const data = await must(client.auth.signUp({ email, password, options: { data: { username, display_name: displayName }, emailRedirectTo: `${window.location.origin}/` } }));
  return { user: data.user, confirmEmail: !data.session };
}
export async function signIn(email: string, password: string) {
  const client = await cloud();
  return (await must(client.auth.signInWithPassword({ email, password }))).user as User;
}
/** Emails a link that opens Shelf ready to choose a new password. */
export async function sendPasswordReset(email: string) {
  const client = await cloud();
  await must(client.auth.resetPasswordForEmail(email, { redirectTo: `${window.location.origin}/?reset` }));
}

/** When Shelf was opened from a reset (or confirmation) email, the link's
 * hash carries a session or an error. Returns what it was, after taking it
 * out of the address so it is never left in history. */
export async function takeAuthFromUrl(): Promise<{ kind: "recovery" | "signedin" } | { kind: "error"; message: string } | null> {
  const hash = window.location.hash;
  if (!/[#&](access_token|error_code|error)=/.test(hash)) return null;
  const params = new URLSearchParams(hash.slice(1));
  window.history.replaceState(null, "", `${window.location.pathname}#/settings`);
  window.dispatchEvent(new HashChangeEvent("hashchange"));
  const error = params.get("error_description") || params.get("error");
  if (error) {
    return { kind: "error", message: /expired|invalid/i.test(error) ? "That email link has expired or was already used. Ask for a new one below." : error.replace(/\+/g, " ") };
  }
  const access_token = params.get("access_token"), refresh_token = params.get("refresh_token");
  if (!access_token || !refresh_token) return null;
  const client = await cloud();
  await must(client.auth.setSession({ access_token, refresh_token }));
  return { kind: params.get("type") === "recovery" ? "recovery" : "signedin" };
}

export async function setNewPassword(password: string) {
  const client = await cloud();
  return (await must(client.auth.updateUser({ password }))).user as User;
}

export async function signOut() {
  const client = await cloud();
  // This device only; other phones stay signed in.
  await client.auth.signOut({ scope: "local" });
}

export async function getProfile(id: string): Promise<Profile | null> {
  const client = await cloud();
  return must(client.from("profiles").select(PROFILE_COLUMNS).eq("id", id).maybeSingle());
}
export async function profileByUsername(username: string): Promise<Profile | null> {
  const client = await cloud();
  return must(client.from("profiles").select(PROFILE_COLUMNS).ilike("username", username.replace(/[%_\\]/g, "\\$&")).maybeSingle());
}
export async function updateProfile(id: string, patch: Partial<Pick<Profile, "display_name" | "show_worth" | "worth" | "username">>) {
  const client = await cloud();
  return must(client.from("profiles").update(patch).eq("id", id).select(PROFILE_COLUMNS).single()) as Promise<Profile>;
}
export async function searchProfiles(term: string): Promise<Profile[]> {
  const client = await cloud();
  // "_" stays: in a LIKE pattern it matches any one character, including "_".
  const clean = term.trim().replace(/[%\\,()*:]/g, "");
  if (!clean) return [];
  return ((await must(client.from("profiles").select(PROFILE_COLUMNS).or(`username.ilike.%${clean}%,display_name.ilike.%${clean}%`).order("username").limit(20))) ?? []) as Profile[];
}

// ---- Shelf link (12.41): a shelf anyone with the link can open
export type SharedEdition = Omit<PublicEdition, "user_id" | "pressing_year" | "country" | "extras">;
export type SharedShelf = { username: string; display_name: string; show_collection?: boolean; show_wantlist?: boolean; state: Omit<PublicState, "user_id"> | null; editions: SharedEdition[] };

/** Kept apart from PROFILE_COLUMNS so everything else works before the
 * column exists. */
export async function getShareLink(id: string): Promise<boolean | "unavailable"> {
  const client = await cloud();
  const { data, error } = await client.from("profiles").select("share_link").eq("id", id).maybeSingle();
  if (error) {
    if (error.code === "42703" || error.code === "PGRST204") return "unavailable";
    throw new Error(friendlyError(error));
  }
  return Boolean(data?.share_link);
}
export async function setShareLink(id: string, on: boolean): Promise<boolean> {
  const client = await cloud();
  const row = await must(client.from("profiles").update({ share_link: on }).eq("id", id).select("share_link").single()) as { share_link: boolean };
  return row.share_link;
}
// ---- Who can see what (12.43). Enforced by the database, which doesn't send
// what is hidden; read here to explain an empty list and to change the choices.
export type Privacy = { show_profile: boolean; show_collection: boolean; show_wantlist: boolean; show_ratings: boolean };
const PRIVACY_COLUMNS = "show_profile, show_collection, show_wantlist, show_ratings";
export async function getPrivacy(id: string): Promise<Privacy | "unavailable"> {
  const client = await cloud();
  const { data, error } = await client.from("profiles").select(PRIVACY_COLUMNS).eq("id", id).maybeSingle();
  if (error) {
    if (error.code === "42703" || error.code === "PGRST204") return "unavailable";
    throw new Error(friendlyError(error));
  }
  return (data as Privacy | null) ?? "unavailable";
}
export async function setPrivacy(id: string, patch: Partial<Privacy>): Promise<Privacy> {
  const client = await cloud();
  return await must(client.from("profiles").update(patch).eq("id", id).select(PRIVACY_COLUMNS).single()) as Privacy;
}
/** For visitors without an account, so it doesn't load the accounts library.
 * Null when nobody by that name shares their shelf. */
export async function sharedShelf(username: string): Promise<SharedShelf | null> {
  if (!cloudConfigured) return null;
  const response = await fetch(`${SUPABASE_URL}/rest/v1/rpc/shared_shelf`, {
    method: "POST",
    headers: { apikey: SUPABASE_PUBLISHABLE_KEY, "Content-Type": "application/json" },
    body: JSON.stringify({ name: username }),
  });
  if (response.status === 404) return null;
  if (!response.ok) throw new Error("That shelf didn't load. Try again in a moment.");
  return await response.json() as SharedShelf | null;
}

// ---- Curated shelves (12.45). Missing until supabase/curated-shelves.sql has
// been run; everything else works without it.
const NOT_THERE = new Set(["42P01", "PGRST205", "PGRST202"]);
export async function fetchMyShelves(userId: string): Promise<RemoteShelfRow[] | "unavailable"> {
  const client = await cloud();
  const { data, error } = await client.from("curated_shelves").select("id, title, description, films, theme, design, bookends, visibility, made_at, deleted, updated_at").eq("user_id", userId).limit(1000);
  if (error) {
    if (NOT_THERE.has(error.code)) return "unavailable";
    throw new Error(friendlyError(error));
  }
  return data as RemoteShelfRow[];
}
/** The server's time for it, or null when that id is another account's. */
export async function saveShelf(shelf: CuratedShelf): Promise<string | null> {
  const client = await cloud();
  const { data, error } = await client.from("curated_shelves").upsert(toShelfRow(shelf), { onConflict: "id" }).select("updated_at").single();
  if (error) {
    if (error.code === "42501") return null;
    throw new Error(friendlyError(error));
  }
  return (data as { updated_at: string }).updated_at;
}
export type OpenShelf = { shelf: CuratedShelf; username: string; displayName: string; profileOpen: boolean };
/** Someone's shelf from its link; null when it is private, gone or unknown. */
export async function openShelf(id: string, signedIn: boolean): Promise<OpenShelf | null> {
  const found = await shelfCall("curated_shelf", { shelf_id: id }, signedIn) as Record<string, unknown> | null;
  const shelf = cleanShelf(found);
  return shelf && found ? { shelf, username: String(found.username ?? ""), displayName: String(found.display_name ?? ""), profileOpen: found.profile_open === true } : null;
}
export async function publicShelves(username: string, signedIn: boolean): Promise<CuratedShelf[]> {
  const found = await shelfCall("public_shelves", { name: username }, signedIn);
  return (Array.isArray(found) ? found : []).map(cleanShelf).filter((shelf): shelf is CuratedShelf => Boolean(shelf));
}
// ---- Explore and saved shelves (12.46, supabase/explore.sql)
export type ListedShelf = CuratedShelf & { username: string; displayName: string };
const EXPLORE_PAGE = 24;
function listed(found: unknown): ListedShelf[] {
  return (Array.isArray(found) ? found : []).flatMap((row) => {
    const shelf = cleanShelf(row);
    return shelf ? [{ ...shelf, username: String(row.username ?? ""), displayName: String(row.display_name ?? "") }] : [];
  });
}
export async function exploreShelves({ term = "", following = false, skip = 0 }: { term?: string; following?: boolean; skip?: number }, signedIn: boolean): Promise<{ shelves: ListedShelf[]; more: boolean } | "unavailable"> {
  const found = await shelfCall("explore_shelves", { term: term.slice(0, 80), following, skip }, signedIn);
  return Array.isArray(found) ? { shelves: listed(found), more: found.length === EXPLORE_PAGE } : "unavailable";
}
/** `closed`: saved shelves their owner has since stopped sharing. */
export async function mySavedShelves(): Promise<{ shelves: ListedShelf[]; closed: number } | "unavailable"> {
  const found = await shelfCall("my_saved_shelves", {}, true) as { shelves?: unknown; closed?: unknown } | null;
  return found ? { shelves: listed(found.shelves), closed: Number(found.closed) || 0 } : "unavailable";
}
/** Save, forget, or (null) ask; answers whether it is saved now, or null
 * where saving isn't switched on. */
export async function keepShelf(id: string, keep: boolean | null): Promise<boolean | null> {
  const found = await shelfCall("save_shelf", { shelf_id: id, keep }, true);
  return typeof found === "boolean" ? found : null;
}
async function shelfCall(name: string, args: Record<string, string | number | boolean | null>, signedIn: boolean): Promise<unknown> {
  if (!cloudConfigured) return null;
  if (signedIn) {
    const client = await cloud();
    const { data, error } = await client.rpc(name, args);
    if (error) {
      if (NOT_THERE.has(error.code)) return null;
      throw new Error(friendlyError(error));
    }
    return data;
  }
  // Visitors: a plain request, so the accounts library isn't loaded.
  const response = await fetch(`${SUPABASE_URL}/rest/v1/rpc/${name}`, { method: "POST", headers: { apikey: SUPABASE_PUBLISHABLE_KEY, "Content-Type": "application/json" }, body: JSON.stringify(args) });
  if (response.status === 404) return null;
  if (!response.ok) throw new Error("That shelf didn't load. Try again in a moment.");
  return response.json();
}

// ---- Own collection
export async function fetchMyEditions(userId: string): Promise<RemoteEditionRow[]> {
  const client = await cloud();
  const rows: RemoteEditionRow[] = [];
  for (let from = 0; ; from += 1000) {
    const page = await must(client.from("editions").select("*").eq("user_id", userId).order("id").range(from, from + 999)) as RemoteEditionRow[];
    rows.push(...page);
    if (page.length < 1000) return rows;
  }
}
export async function upsertEditions(rows: EditionRow[]): Promise<{ id: string; updated_at: string }[]> {
  const client = await cloud();
  const out: { id: string; updated_at: string }[] = [];
  for (let index = 0; index < rows.length; index += 200) {
    out.push(...(await must(client.from("editions").upsert(rows.slice(index, index + 200), { onConflict: "user_id,id" }).select("id, updated_at")) as { id: string; updated_at: string }[]));
  }
  return out;
}
export async function fetchMyState(userId: string): Promise<RemoteStateRow | null> {
  const client = await cloud();
  return must(client.from("user_state").select("shelf, ratings, shelf_theme, bookends, poster_choices, updated_at").eq("user_id", userId).maybeSingle());
}
export async function upsertState(state: StateRow): Promise<string> {
  const client = await cloud();
  const row = await must(client.from("user_state").upsert(state, { onConflict: "user_id" }).select("updated_at").single()) as { updated_at: string };
  return row.updated_at;
}

// ---- Other people
export async function publicCollection(userId: string) {
  const client = await cloud();
  const [editions, state] = await Promise.all([
    must(client.from("public_editions").select("*").eq("user_id", userId).order("added_at", { ascending: false }).limit(5000)) as Promise<PublicEdition[]>,
    must(client.from("public_user_state").select("*").eq("user_id", userId).maybeSingle()) as Promise<PublicState | null>,
  ]);
  return { editions, state };
}
export async function followCounts(userId: string) {
  const client = await cloud();
  const [followers, following] = await Promise.all([
    client.from("follows").select("follower_id", { count: "exact", head: true }).eq("followee_id", userId),
    client.from("follows").select("followee_id", { count: "exact", head: true }).eq("follower_id", userId),
  ]);
  return { followers: followers.count ?? 0, following: following.count ?? 0 };
}
export async function followingIds(userId: string): Promise<string[]> {
  const client = await cloud();
  const rows = await must(client.from("follows").select("followee_id").eq("follower_id", userId).limit(1000)) as { followee_id: string }[];
  return rows.map((row) => row.followee_id);
}
export async function followerIds(userId: string): Promise<string[]> {
  const client = await cloud();
  const rows = await must(client.from("follows").select("follower_id").eq("followee_id", userId).limit(1000)) as { follower_id: string }[];
  return rows.map((row) => row.follower_id);
}
export async function profilesByIds(ids: string[]): Promise<Profile[]> {
  if (!ids.length) return [];
  const client = await cloud();
  return ((await must(client.from("profiles").select(PROFILE_COLUMNS).in("id", ids.slice(0, 1000)))) ?? []) as Profile[];
}
export async function follow(followeeId: string) {
  const client = await cloud();
  await must(client.from("follows").insert({ followee_id: followeeId }));
}
export async function unfollow(me: string, followeeId: string) {
  const client = await cloud();
  await must(client.from("follows").delete().eq("follower_id", me).eq("followee_id", followeeId));
}
// Latest additions by the people someone follows.
export async function followFeed(me: string): Promise<FeedEntry[]> {
  const ids = await followingIds(me);
  if (!ids.length) return [];
  const client = await cloud();
  const [editions, profiles] = await Promise.all([
    must(client.from("public_editions").select("*").in("user_id", ids).order("added_at", { ascending: false }).limit(30)) as Promise<PublicEdition[]>,
    profilesByIds(ids),
  ]);
  const byId = new Map(profiles.map((profile) => [profile.id, profile]));
  return editions.flatMap((edition) => (byId.get(edition.user_id) ? [{ edition, profile: byId.get(edition.user_id) as Profile }] : []));
}
