"use client";

import { ArrowLeft, Search } from "lucide-react";
import { useEffect, useState } from "react";
import * as cloudApi from "../lib/cloud-client";
import type { ListedShelf } from "../lib/cloud-client";
import type { CuratedShelf } from "../lib/curated-shelves";
import { ShelfCards, type BookFor } from "./curated-shelves";
import { Button } from "./ui/button";

export type ExploreTab = "all" | "following" | "saved";
type Common = { signedIn: boolean; myName: string; bookFor: BookFor; owned: Set<string>; onOpen: (id: string) => void };

/** "By Quinn · you own 5" under a shelf's title. */
function byline(shelf: CuratedShelf, myName: string, owned: Set<string>) {
  const { username, displayName } = shelf as ListedShelf;
  if (username === myName) return "By you";
  const have = shelf.films.filter((film) => owned.has(film.key)).length;
  return `By ${displayName || username}${have ? ` · you own ${have === shelf.films.length ? "them all" : have}` : ""}`;
}

// #/explore: public shelves by other people, the ones from people you follow,
// and the ones you saved.
export function ExplorePage({ tab, onTab, signedIn, myName, bookFor, owned, onOpen, onBack, onFindPeople, onNew, onSignIn }: Common & {
  tab: ExploreTab;
  onTab: (tab: ExploreTab) => void;
  onBack: () => void;
  onFindPeople: () => void;
  onNew: () => void;
  onSignIn: () => void;
}) {
  const [term, setTerm] = useState("");
  const [found, setFound] = useState<{ query: string; shelves: ListedShelf[]; more: boolean; closed: number } | "unavailable" | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const searching = tab === "saved" ? "" : term.trim();
  const query = `${signedIn}|${tab}|${searching}`;
  const needsAccount = tab !== "all" && !signedIn;

  useEffect(() => {
    if (needsAccount) return;
    let live = true;
    const timer = window.setTimeout(async () => {
      try {
        const answer = tab === "saved" ? await cloudApi.mySavedShelves() : await cloudApi.exploreShelves({ term: searching, following: tab === "following" }, signedIn);
        if (!live) return;
        setError("");
        setFound(answer === "unavailable" ? answer : { query, more: false, closed: 0, ...answer });
      } catch (problem) { if (live) setError(cloudApi.friendlyError(problem)); }
    }, searching ? 300 : 0);
    return () => { live = false; window.clearTimeout(timer); };
  }, [query, tab, searching, signedIn, needsAccount]);

  async function loadMore() {
    if (!found || found === "unavailable") return;
    setBusy(true);
    try {
      const next = await cloudApi.exploreShelves({ term: searching, following: tab === "following", skip: found.shelves.length }, signedIn);
      if (next !== "unavailable") setFound((current) => {
        // The search may have changed while this was on its way.
        if (!current || current === "unavailable" || current.query !== query) return current;
        const have = new Set(current.shelves.map((shelf) => shelf.id));
        return { ...current, shelves: [...current.shelves, ...next.shelves.filter((shelf) => !have.has(shelf.id))], more: next.more };
      });
    } catch (problem) { setError(cloudApi.friendlyError(problem)); } finally { setBusy(false); }
  }

  const answer = found && found !== "unavailable" && found.query.startsWith(`${signedIn}|${tab}|`) ? found : null;
  return (
    <section className="explore-page" aria-labelledby="explore-title">
      <button type="button" className="detail-back-link" onClick={onBack}><ArrowLeft aria-hidden="true" /> Home</button>
      <header><p className="eyebrow">Curated by collectors</p><h1 id="explore-title">Explore shelves</h1></header>
      <div className="explore-bar">
        <div className="people-tabs" role="group" aria-label="Show">{([["all", "Everyone"], ["following", "Following"], ["saved", "Saved"]] as const).map(([id, label]) => <button key={id} type="button" aria-pressed={tab === id} onClick={() => onTab(id)}>{label}</button>)}</div>
        {signedIn && <button type="button" className="show-all" onClick={onFindPeople}>Find people</button>}
      </div>
      {found === "unavailable" ? <p className="people-empty">Explore isn&rsquo;t switched on for this app yet.</p>
        : needsAccount ? <div><p className="people-empty">{tab === "saved" ? "With a free account you can save shelves you like and find them here on every device." : "With a free account you can follow collectors and see their new shelves here."}</p><div className="shared-actions"><Button type="button" onClick={onSignIn}>Create account or sign in</Button></div></div>
        : <>
          {tab !== "saved" && <div className="search-box people-search"><Search aria-hidden="true" /><input type="search" value={term} onChange={(event) => setTerm(event.target.value)} placeholder="Search by shelf, film or collector" aria-label="Search shelves" /></div>}
          {error ? <p className="account-error" role="alert">{error}</p> : !answer ? <p className="people-empty" role="status">Loading…</p> : <>
            {answer.shelves.length ? <ShelfCards shelves={answer.shelves} bookFor={bookFor} onOpen={onOpen} note={(shelf) => byline(shelf, myName, owned)} />
              : tab === "saved" ? !answer.closed && <p className="people-empty">Nothing saved yet. Open a shelf you like and choose Save.</p>
              : answer.query.split("|").slice(2).join("|") ? <p className="people-empty" role="status">No shelves match that.</p>
              : tab === "following" ? <p className="people-empty">No public shelves from the people you follow yet.</p>
              : <div><p className="people-empty">No public shelves yet. Make one and set it to Public, and it will be the first here.</p><div className="shared-actions"><Button type="button" onClick={onNew}>New shelf</Button></div></div>}
            {answer.closed > 0 && <p className="people-empty">{answer.closed === 1 ? "One shelf you saved is" : `${answer.closed} shelves you saved are`} no longer shared.</p>}
            {answer.more && answer.query === query && <button type="button" className="show-all" disabled={busy} onClick={() => void loadMore()}>{busy ? "Loading…" : "Show more"}</button>}
          </>}
        </>}
    </section>
  );
}

/** Home: the latest few, once there are some. */
export function ExploreTeaser({ signedIn, myName, bookFor, owned, onOpen, onExplore }: Common & { onExplore: () => void }) {
  const [shelves, setShelves] = useState<ListedShelf[]>([]);
  useEffect(() => {
    let live = true;
    cloudApi.exploreShelves({}, signedIn).then((answer) => { if (live && answer !== "unavailable") setShelves(answer.shelves); }).catch(() => undefined);
    return () => { live = false; };
  }, [signedIn]);
  const others = shelves.filter((shelf) => shelf.username !== myName).slice(0, 3);
  if (!others.length) return null;
  return (
    <section className="home-section" aria-labelledby="explore-teaser-title">
      <div className="home-section-heading"><div><p className="eyebrow">Curated by collectors</p><h2 id="explore-teaser-title">Shelves to explore</h2></div><button type="button" onClick={onExplore}>Explore</button></div>
      <ShelfCards shelves={others} bookFor={bookFor} onOpen={onOpen} note={(shelf) => byline(shelf, myName, owned)} />
    </section>
  );
}
