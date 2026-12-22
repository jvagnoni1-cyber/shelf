"use client";

import { Link2, Share2 } from "lucide-react";
import { useEffect, useState } from "react";
import * as cloudApi from "../lib/cloud-client";
import type { CloudAccount } from "../lib/use-cloud-account";
import { Button } from "./ui/button";

export function shelfLinkFor(username: string) {
  return `${window.location.origin}/#/@${username}`;
}

/** Opens the share menu with the link, or copies it where there is none.
 * Resolves to a message for the page ("" when there is nothing to say). */
export async function shareShelfLink(username: string): Promise<string> {
  const url = shelfLinkFor(username);
  // Computers have share menus too, but copying is what people expect there.
  if (navigator.share && window.matchMedia("(pointer: coarse)").matches) {
    try {
      await navigator.share({ url });
      return "";
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return "";
    }
  }
  return copyShelfLink(username);
}

async function copyShelfLink(username: string): Promise<string> {
  try {
    await navigator.clipboard.writeText(shelfLinkFor(username));
    return "Link copied.";
  } catch {
    return `Your link: ${shelfLinkFor(username)}`;
  }
}

/** Whether this account's link is on: null while loading, "unavailable" until
 * the database has been updated (supabase/share-link.sql). */
export function useShelfLink(userId: string | undefined) {
  const [answer, setAnswer] = useState<{ userId: string; on: boolean | "unavailable" } | null>(null);
  useEffect(() => {
    if (!userId) return;
    let live = true;
    cloudApi.getShareLink(userId).then((on) => { if (live) setAnswer({ userId, on }); }).catch(() => undefined);
    return () => { live = false; };
  }, [userId]);
  const on = userId && answer?.userId === userId ? answer.on : null;
  return { on, set: async (next: boolean) => { if (userId) setAnswer({ userId, on: await cloudApi.setShareLink(userId, next) }); } };
}

// Settings: turn the link on or off, and send it.
export function ShelfLinkPanel({ account }: { account: CloudAccount }) {
  const link = useShelfLink(account.user?.id);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const username = account.profile?.username;
  if (!account.user || account.recovering || !username) return null;
  const on = link.on === true;
  return (
    <section className="settings-panel shelf-link-panel" id="settings-link" aria-labelledby="settings-link-title">
      <h2 id="settings-link-title">Shelf link</h2>
      <p>A link friends can open without an account. It shows your name, shelf, collection, wantlist and edition ratings. It never shows what you paid, what anything is worth, your notes, where you bought things or your email.</p>
      {link.on === "unavailable" ? <p className="account-notice">Shelf links aren&rsquo;t switched on for this app yet.</p> : <>
        <label className="account-toggle">
          <input type="checkbox" checked={on} disabled={busy || link.on === null} onChange={async (event) => {
            const next = event.target.checked;
            setBusy(true); setError(""); setMessage("");
            try { await link.set(next); setMessage(next ? "Your link is on." : "Your link is off. It no longer opens for people who aren’t signed in."); }
            catch (problem) { setError(cloudApi.friendlyError(problem)); }
            finally { setBusy(false); }
          }} />
          <span>Let anyone with the link see my shelf</span>
        </label>
        {on && <>
          <p className="shelf-link-address">{shelfLinkFor(username)}</p>
          <div className="backup-actions">
            <Button type="button" onClick={async () => setMessage(await shareShelfLink(username))}><Share2 aria-hidden="true" /> Share link</Button>
            <Button type="button" variant="outline" onClick={async () => setMessage(await copyShelfLink(username))}><Link2 aria-hidden="true" /> Copy</Button>
          </div>
        </>}
      </>}
      <p role="status" className="shelf-link-status">{message}</p>
      {error && <p className="account-error" role="alert">{error}</p>}
      <p className="account-privacy">People signed in to Shelf can find your shelf by your username whether this is on or off.</p>
    </section>
  );
}

// The shelf page: send the link, or go and turn it on first.
export function ShelfLinkButton({ account, onSetUp }: { account: CloudAccount; onSetUp: () => void }) {
  const link = useShelfLink(account.user?.id);
  const [message, setMessage] = useState("");
  if (!account.configured) return null;
  const username = account.profile?.username;
  return <>
    <button type="button" onClick={async () => { if (link.on === true && username) setMessage(await shareShelfLink(username)); else onSetUp(); }}><Link2 aria-hidden="true" /> Share a link</button>
    {message && <p role="status">{message}</p>}
  </>;
}
