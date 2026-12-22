"use client";

import { useEffect, useState } from "react";
import * as cloudApi from "../lib/cloud-client";
import type { Privacy } from "../lib/cloud-client";
import type { CloudAccount } from "../lib/use-cloud-account";

const CHOICES: { key: keyof Privacy; title: string; detail: string }[] = [
  { key: "show_profile", title: "Let people find me", detail: "People signed in to Shelf can search for you, follow you and see your ten-film shelf. Curated shelves you make public are listed in Explore." },
  { key: "show_collection", title: "Show my collection", detail: "The editions you own." },
  { key: "show_wantlist", title: "Show my wantlist", detail: "The films you’re hunting for." },
  { key: "show_ratings", title: "Show my edition ratings", detail: "Your stars and your average." },
];

/** Null while loading; "unavailable" until supabase/privacy.sql has been run. */
export function usePrivacy(userId: string | undefined) {
  const [answer, setAnswer] = useState<{ userId: string; value: Privacy | "unavailable" } | null>(null);
  useEffect(() => {
    if (!userId) return;
    let live = true;
    cloudApi.getPrivacy(userId).then((value) => { if (live) setAnswer({ userId, value }); }).catch(() => undefined);
    return () => { live = false; };
  }, [userId]);
  const value = userId && answer?.userId === userId ? answer.value : null;
  return { value, set: async (patch: Partial<Privacy>) => { if (userId) setAnswer({ userId, value: await cloudApi.setPrivacy(userId, patch) }); } };
}

export function PrivacyChoices({ privacy }: { privacy: ReturnType<typeof usePrivacy> }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const value = privacy.value === "unavailable" ? null : privacy.value;
  return (
    <div className="privacy-choices">
      {CHOICES.map(({ key, title, detail }) => <label key={key} className="account-toggle">
        <input type="checkbox" checked={value?.[key] ?? false} disabled={!value || busy} onChange={async (event) => {
          const next = event.target.checked;
          setBusy(true); setError("");
          try { await privacy.set({ [key]: next }); } catch (problem) { setError(cloudApi.friendlyError(problem)); } finally { setBusy(false); }
        }} />
        <span><strong>{title}</strong><small>{detail}</small></span>
      </label>)}
      {error && <p className="account-error" role="alert">{error}</p>}
    </div>
  );
}

// Settings: who can see what.
export function PrivacyPanel({ account }: { account: CloudAccount }) {
  const privacy = usePrivacy(account.user?.id);
  if (!account.user || account.recovering) return null;
  return (
    <section className="settings-panel" id="settings-privacy" aria-labelledby="settings-privacy-title">
      <h2 id="settings-privacy-title">Who can see what</h2>
      {privacy.value === "unavailable" ? <p className="account-notice">These choices aren&rsquo;t switched on for this app yet. For now, people signed in to Shelf can see your collection, wantlist, shelf and ratings.</p> : <>
        <p>For people on Shelf, and for anyone you send your shelf link. Each curated shelf has its own setting, on the shelf itself.</p>
        <PrivacyChoices privacy={privacy} />
      </>}
      <p className="account-privacy">What you paid, your notes, condition, where you bought things, and each copy&rsquo;s story, photos and loans are never shown to anyone.</p>
    </section>
  );
}
