"use client";

import { ArrowLeft, Grid3X3, Library, Search, UserCheck, UserPlus, Users } from "lucide-react";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import type { CSSProperties } from "react";
import * as cloudApi from "../lib/cloud-client";
import type { FeedEntry, Profile, PublicEdition, PublicState } from "../lib/cloud-client";
import { filmKey } from "../lib/film-keys";
import { initialsOf } from "./account-panel";
import { LibraryStacks, type StackBook } from "./library-stacks";
import { isSpineDesign } from "./movie-spine";
import { averageOf, editionStars } from "../lib/edition-ratings";

export type PosterArgs = { title: string; year?: number; artworkUrl?: string; cover?: string };
type RenderPoster = (args: PosterArgs) => ReactNode;
type FilmLookup = (key: string) => { title: string; year?: number; artworkUrl?: string } | undefined;

export function Avatar({ profile, large = false }: { profile: Pick<Profile, "display_name" | "username">; large?: boolean }) {
  return <span className={`profile-avatar${large ? " large" : ""}`} aria-hidden="true">{initialsOf(profile.display_name || profile.username)}</span>;
}

export function FollowButton({ me, target, following, onChange }: { me: string; target: Profile; following: boolean; onChange: (following: boolean) => void }) {
  const [busy, setBusy] = useState(false);
  if (me === target.id) return null;
  return (
    <button type="button" className={`follow-button${following ? " following" : ""}`} disabled={busy} aria-pressed={following}
      onClick={async () => {
        setBusy(true);
        try {
          if (following) await cloudApi.unfollow(me, target.id); else await cloudApi.follow(target.id);
          onChange(!following);
        } catch { /* Leave the button as it was. */ } finally { setBusy(false); }
      }}>
      {following ? <><UserCheck aria-hidden="true" /> Following</> : <><UserPlus aria-hidden="true" /> Follow</>}
      <span className="sr-only"> {target.display_name || target.username}</span>
    </button>
  );
}

function PersonRow({ me, profile, following, onFollowChange, onOpen }: { me: string; profile: Profile; following: boolean; onFollowChange: (value: boolean) => void; onOpen: () => void }) {
  return (
    <li className="person-row">
      <button type="button" className="person-row-open" onClick={onOpen}>
        <Avatar profile={profile} />
        <span><strong>{profile.display_name || profile.username}</strong><span>@{profile.username}</span></span>
      </button>
      <FollowButton me={me} target={profile} following={following} onChange={onFollowChange} />
    </li>
  );
}

// #/people: find people, and who you follow and who follows you.
export function PeoplePage({ me, onOpenUser, onBack }: { me: string; onOpenUser: (username: string) => void; onBack: () => void }) {
  const [term, setTerm] = useState("");
  const [results, setResults] = useState<Profile[] | null>(null);
  const [list, setList] = useState<"following" | "followers">("following");
  const [following, setFollowing] = useState<Set<string>>(new Set());
  const [people, setPeople] = useState<{ following: Profile[]; followers: Profile[] } | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let live = true;
    void (async () => {
      try {
        const [followingList, followerList] = await Promise.all([cloudApi.followingIds(me), cloudApi.followerIds(me)]);
        const profiles = await cloudApi.profilesByIds([...new Set([...followingList, ...followerList])]);
        const byId = new Map(profiles.map((profile) => [profile.id, profile]));
        if (!live) return;
        setFollowing(new Set(followingList));
        setPeople({ following: followingList.flatMap((id) => byId.get(id) ?? []), followers: followerList.flatMap((id) => byId.get(id) ?? []) });
      } catch (problem) { if (live) setError(cloudApi.friendlyError(problem)); }
    })();
    return () => { live = false; };
  }, [me]);

  useEffect(() => {
    const clean = term.trim();
    if (clean.length < 2) return;
    let live = true;
    const timer = window.setTimeout(() => {
      cloudApi.searchProfiles(clean).then((found) => { if (live) setResults(found); }).catch((problem) => { if (live) setError(cloudApi.friendlyError(problem)); });
    }, 250);
    return () => { live = false; window.clearTimeout(timer); };
  }, [term]);

  const setFollow = (id: string, value: boolean) => setFollowing((current) => { const next = new Set(current); if (value) next.add(id); else next.delete(id); return next; });
  const shown = term.trim().length >= 2 ? results : null;

  return (
    <section className="people-page" aria-labelledby="people-title">
      <button type="button" className="detail-back-link" onClick={onBack}><ArrowLeft aria-hidden="true" /> Profile</button>
      <header><p className="eyebrow">Friends</p><h1 id="people-title">Find people</h1></header>
      <div className="search-box people-search"><Search aria-hidden="true" /><input type="search" value={term} onChange={(event) => setTerm(event.target.value)} placeholder="Search by name or username" aria-label="Search people" autoCapitalize="none" spellCheck={false} /></div>
      {error && <p className="account-error" role="alert">{error}</p>}
      {shown ? (
        shown.length ? <ul className="person-list" aria-label="Search results">{shown.map((profile) => <PersonRow key={profile.id} me={me} profile={profile} following={following.has(profile.id)} onFollowChange={(value) => setFollow(profile.id, value)} onOpen={() => onOpenUser(profile.username)} />)}</ul> : <p className="people-empty">Nobody by that name yet. Send them the link to Shelf.</p>
      ) : <>
        <div className="people-tabs" role="group" aria-label="Show">
          <button type="button" aria-pressed={list === "following"} onClick={() => setList("following")}>Following {people ? people.following.length : ""}</button>
          <button type="button" aria-pressed={list === "followers"} onClick={() => setList("followers")}>Followers {people ? people.followers.length : ""}</button>
        </div>
        {people && (people[list].length ? <ul className="person-list" aria-label={list === "following" ? "People you follow" : "Your followers"}>{people[list].map((profile) => <PersonRow key={profile.id} me={me} profile={profile} following={following.has(profile.id)} onFollowChange={(value) => setFollow(profile.id, value)} onOpen={() => onOpenUser(profile.username)} />)}</ul>
          : <p className="people-empty">{list === "following" ? "You're not following anyone yet. Search for a friend above." : "No followers yet. Share your username so friends can find you."}</p>)}
      </>}
    </section>
  );
}

const money = new Intl.NumberFormat("en-AU", { style: "currency", currency: "AUD", maximumFractionDigits: 0 });

// #/u/<username>: someone's profile, shelf and collection, read-only.
export function PublicProfilePage({ username, me, renderPoster, filmForKey, onOpenFilm, onOpenOwnProfile, onBack }: {
  username: string;
  me: string;
  renderPoster: RenderPoster;
  filmForKey: FilmLookup;
  onOpenFilm: (key: string) => void;
  onOpenOwnProfile: () => void;
  onBack: () => void;
}) {
  const [data, setData] = useState<{ profile: Profile; editions: PublicEdition[]; state: PublicState | null; counts: { followers: number; following: number }; following: boolean } | null | "missing">(null);
  const [error, setError] = useState("");
  const [tab, setTab] = useState<"owned" | "wanted">("owned");
  const [view, setView] = useState<"grid" | "shelves">("grid");

  useEffect(() => {
    let live = true;
    void (async () => {
      try {
        const profile = await cloudApi.profileByUsername(username);
        if (!profile) { if (live) setData("missing"); return; }
        const [collection, counts, followingList] = await Promise.all([cloudApi.publicCollection(profile.id), cloudApi.followCounts(profile.id), cloudApi.followingIds(me)]);
        if (live) setData({ profile, ...collection, counts, following: followingList.includes(profile.id) });
      } catch (problem) { if (live) setError(cloudApi.friendlyError(problem)); }
    })();
    return () => { live = false; };
  }, [username, me]);

  const loaded = data && data !== "missing" ? data : null;
  const owned = useMemo(() => loaded?.editions.filter((edition) => edition.status === "owned") ?? [], [loaded]);
  const wanted = useMemo(() => loaded?.editions.filter((edition) => edition.status === "wanted") ?? [], [loaded]);

  if (error) return <section className="people-page"><button type="button" className="detail-back-link" onClick={onBack}><ArrowLeft aria-hidden="true" /> Back</button><p className="account-error" role="alert">{error}</p></section>;
  if (data === "missing") return <section className="people-page"><button type="button" className="detail-back-link" onClick={onBack}><ArrowLeft aria-hidden="true" /> Back</button><h1>No one called @{username}</h1></section>;
  if (!loaded) return <section className="people-page" aria-busy="true"><p className="people-empty">Loading…</p></section>;

  const { profile, state, counts } = loaded;
  const name = profile.display_name || profile.username;
  // Edition stars only (12.35); film ratings from older versions don't count.
  const average = averageOf(editionStars(state?.ratings ?? {}, owned.map((edition) => edition.id)));
  const editionByFilm = new Map(owned.map((edition) => [filmKey(edition.title, edition.year ?? undefined), edition]));
  const shelf = (state?.shelf ?? []).flatMap((key) => {
    const edition = editionByFilm.get(key);
    const film = filmForKey(key);
    if (!film && !edition) return [];
    return [{ key, title: edition?.title ?? film?.title ?? key, year: edition?.year ?? film?.year, artworkUrl: edition?.artwork_url || film?.artworkUrl, cover: edition?.cover || undefined }];
  });
  const firstAdded = Math.min(...owned.map((edition) => Number(edition.added_at) || Infinity));
  const list = tab === "owned" ? owned : wanted;
  // Acquisition numbers for Archive spines: the order things were added.
  const acquired = new Map([...owned].sort((a, b) => (Number(a.added_at) || 0) - (Number(b.added_at) || 0)).map((edition, index) => [edition.id, index + 1]));
  const ownerDesign = isSpineDesign(state?.bookends?.spineDesign) ? state.bookends.spineDesign : undefined;
  const books: StackBook[] = list.map((edition) => {
    const key = filmKey(edition.title, edition.year ?? undefined);
    const first = edition.title.trim().charAt(0).toUpperCase();
    return { id: edition.id, key, title: edition.title, year: edition.year ?? undefined, director: edition.director, format: edition.format, label: edition.label, edition: edition.edition,
      packaging: edition.packaging, discs: Number(edition.disc_count) || undefined, catalogue: acquired.get(edition.id),
      coverSrc: edition.cover || edition.artwork_url || filmForKey(key)?.artworkUrl || "",
      group: /[A-Z]/.test(first) ? first : "#" };
  }).sort((a, b) => a.title.localeCompare(b.title));

  return (
    <div className="profile-page profile-home public-profile">
      <button type="button" className="detail-back-link" onClick={onBack}><ArrowLeft aria-hidden="true" /> Back</button>
      <section className="profile-head" aria-labelledby="public-profile-title">
        <Avatar profile={profile} large />
        <div className="profile-head-text">
          <h1 id="public-profile-title">{name}</h1>
          <p>@{profile.username}{Number.isFinite(firstAdded) ? ` · Collecting since ${new Date(firstAdded).toLocaleDateString("en-AU", { month: "long", year: "numeric" })}` : ""}</p>
          <p className="profile-follow-counts"><strong>{counts.followers}</strong> followers · <strong>{counts.following}</strong> following</p>
        </div>
        {profile.id === me ? <button type="button" className="follow-button" onClick={onOpenOwnProfile}>This is you</button>
          : <FollowButton me={me} target={profile} following={loaded.following} onChange={(value) => setData({ ...loaded, following: value, counts: { ...counts, followers: counts.followers + (value ? 1 : -1) } })} />}
      </section>

      {/* Only figures this person has: no row of dashes for a rating or worth
          they haven't given or shared. */}
      <div className="profile-stats profile-figures" aria-label={`${name}'s collection`} style={{ "--stat-cols": 2 + (average ? 1 : 0) + (profile.show_worth && profile.worth !== null ? 1 : 0) } as CSSProperties}>
        <div><strong>{owned.length}</strong><span>Collected</span></div>
        <div><strong>{wanted.length}</strong><span>Wanted</span></div>
        {average > 0 && <div><strong>★{average.toFixed(1)}</strong><span>Edition rating</span></div>}
        {profile.show_worth && profile.worth !== null && <div><strong>{money.format(profile.worth)}</strong><span>Worth</span></div>}
      </div>

      {shelf.length > 0 && <section className="home-section profile-favourites">
        <div className="home-section-heading"><div><p className="eyebrow">Top ten</p><h2>On {name}&rsquo;s shelf</h2></div></div>
        <ol className="profile-fav-row">{shelf.map((film) => <li key={film.key}><button type="button" onClick={() => onOpenFilm(film.key)}><span className="sr-only">Open {film.title}</span>{renderPoster(film)}</button></li>)}</ol>
      </section>}

      <section className="home-section">
        <div className="home-section-heading">
          <div className="people-tabs" role="group" aria-label="Show">
            <button type="button" aria-pressed={tab === "owned"} onClick={() => setTab("owned")}>Collection {owned.length}</button>
            <button type="button" aria-pressed={tab === "wanted"} onClick={() => setTab("wanted")}>Wantlist {wanted.length}</button>
          </div>
          <div className="view-switch public-view-switch" role="group" aria-label="Choose view">
            <button type="button" aria-pressed={view === "grid"} aria-label="Grid view" onClick={() => setView("grid")}><Grid3X3 aria-hidden="true" /></button>
            <button type="button" aria-pressed={view === "shelves"} aria-label="Shelves view" onClick={() => setView("shelves")}><Library aria-hidden="true" /></button>
          </div>
        </div>
        {!list.length ? <p className="people-empty">{tab === "owned" ? "Nothing in the collection yet." : "The wantlist is empty."}</p>
          : view === "shelves" ? <LibraryStacks books={books} design={ownerDesign} onOpenFilm={onOpenFilm} renderCover={(book) => renderPoster({ title: book.title, year: book.year, artworkUrl: book.coverSrc })} />
          : <ul className="public-grid">{list.map((edition) => {
            const key = filmKey(edition.title, edition.year ?? undefined);
            return <li key={edition.id}><button type="button" onClick={() => onOpenFilm(key)}>
              {renderPoster({ title: edition.title, year: edition.year ?? undefined, artworkUrl: edition.artwork_url || filmForKey(key)?.artworkUrl, cover: edition.cover || undefined })}
              <strong>{edition.title}</strong>
              <span>{[edition.year, edition.label || edition.format].filter(Boolean).join(" · ")}</span>
            </button></li>;
          })}</ul>}
      </section>
    </div>
  );
}

// Home: what the people you follow added lately.
export function FollowFeed({ me, renderPoster, filmForKey, onOpenFilm, onOpenUser, onFindPeople }: {
  me: string;
  renderPoster: RenderPoster;
  filmForKey: FilmLookup;
  onOpenFilm: (key: string) => void;
  onOpenUser: (username: string) => void;
  onFindPeople: () => void;
}) {
  const [feed, setFeed] = useState<FeedEntry[] | null>(null);
  useEffect(() => {
    let live = true;
    cloudApi.followFeed(me).then((entries) => { if (live) setFeed(entries); }).catch(() => { if (live) setFeed([]); });
    return () => { live = false; };
  }, [me]);
  if (!feed) return null;
  return (
    <section className="home-section" aria-labelledby="feed-title">
      <div className="home-section-heading"><div><p className="eyebrow">Friends</p><h2 id="feed-title">New on their shelves</h2></div><button type="button" onClick={onFindPeople}>Find people</button></div>
      {feed.length ? <ul className="feed-grid">{feed.slice(0, 12).map(({ edition, profile }) => {
        const key = filmKey(edition.title, edition.year ?? undefined);
        return <li key={`${profile.id}-${edition.id}`}>
          <button type="button" className="feed-poster" onClick={() => onOpenFilm(key)}><span className="sr-only">Open {edition.title}</span>{renderPoster({ title: edition.title, year: edition.year ?? undefined, artworkUrl: edition.artwork_url || filmForKey(key)?.artworkUrl, cover: edition.cover || undefined })}</button>
          <button type="button" className="feed-who" onClick={() => onOpenUser(profile.username)}><Avatar profile={profile} /><span>{profile.display_name || profile.username}</span></button>
          <span className="feed-what">{edition.title}{edition.label || edition.format ? ` · ${edition.label || edition.format}` : ""}</span>
        </li>;
      })}</ul> : <button type="button" className="home-feature feed-empty" onClick={onFindPeople}><Users aria-hidden="true" /><strong>Follow your friends</strong><span>See what they add to their shelves here.</span></button>}
    </section>
  );
}

// Own profile: @username, follower counts and a way to find people.
export function OwnFollowLine({ me, username, onOpenPeople }: { me: string; username: string; onOpenPeople: () => void }) {
  const [counts, setCounts] = useState<{ followers: number; following: number } | null>(null);
  useEffect(() => {
    let live = true;
    cloudApi.followCounts(me).then((value) => { if (live) setCounts(value); }).catch(() => undefined);
    return () => { live = false; };
  }, [me]);
  return (
    <div className="own-follow-line">
      <p className="profile-follow-counts">@{username}{counts && <> · <strong>{counts.followers}</strong> followers · <strong>{counts.following}</strong> following</>}</p>
      <button type="button" className="follow-button" onClick={onOpenPeople}><Users aria-hidden="true" /> Find people</button>
    </div>
  );
}
