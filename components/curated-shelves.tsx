"use client";

import { ArrowDown, ArrowLeft, ArrowUp, Bookmark, BookmarkCheck, Check, Globe, Link2, Lock, Pencil, Plus, Search, Share2, Trash2, X } from "lucide-react";
import { useDeferredValue, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import * as cloudApi from "../lib/cloud-client";
import { DESCRIPTION_MAX, filmFromBook, SHELF_FILMS, SHELF_LOOKS, SHELVES_MAX, TITLE_MAX, type CuratedShelf, type ShelfFilm, type Visibility } from "../lib/curated-shelves";
import { searchFilms } from "../lib/film-search";
import { TRIAL_LIMIT } from "../lib/trial";
import type { CloudAccount } from "../lib/use-cloud-account";
import type { CuratedShelves } from "../lib/use-curated-shelves";
import { BookendPicker, ENGRAVING_LIMIT, type BookendSettings } from "./bookends";
import { FilmTiles } from "./compare";
import { DisplayShelf, ShelfStats, type ShelfBook } from "./display-shelf";
import { MovieSpine, SPINE_DESIGNS } from "./movie-spine";
import { copyLink, shareLink } from "./shelf-link";
import { Button } from "./ui/button";

type RenderCover = (book: ShelfBook) => ReactNode;
/** A saved film as a case: from this device's collection where it can be. */
export type BookFor = (film: ShelfFilm) => ShelfBook;

const VISIBILITY: Record<Visibility, { label: string; detail: string; Icon: typeof Lock }> = {
  private: { label: "Private", detail: "Only you can see it.", Icon: Lock },
  link: { label: "Anyone with the link", detail: "People you send the link to. It isn’t listed anywhere.", Icon: Link2 },
  public: { label: "Public", detail: "Anyone can find it in Explore and on your profile. If people can’t find you on Shelf, it stays out of Explore.", Icon: Globe },
};
const curatedLinkFor = (id: string) => `${window.location.origin}/#/s/${id}`;
const countOf = (count: number) => `${count} film${count === 1 ? "" : "s"}`;

/** The plate under the films: what was engraved, else a title short enough. */
function plated(shelf: CuratedShelf): BookendSettings {
  const title = shelf.title.trim();
  return { ...shelf.bookends, name: shelf.bookends.name || (title.length <= ENGRAVING_LIMIT ? title : "") };
}

// ---- Cards: a small cabinet with the first ten spines in it.
export function ShelfCards({ shelves, bookFor, onOpen, showVisibility = false, note, children }: { shelves: CuratedShelf[]; bookFor: BookFor; onOpen: (id: string) => void; showVisibility?: boolean; note?: (shelf: CuratedShelf) => ReactNode; children?: ReactNode }) {
  return (
    <ul className="shelf-cards">
      {shelves.map((shelf) => {
        const { Icon, label } = VISIBILITY[shelf.visibility];
        return <li key={shelf.id}><button type="button" className="shelf-card" data-shelf-theme={shelf.theme} onClick={() => onOpen(shelf.id)}>
          <span className="shelf-card-cabinet" aria-hidden="true" style={{ backgroundImage: `url("/cabinets/${shelf.theme}-wide-${shelf.bookends.light ? "on" : "off"}.webp")` }}>
            <span className="shelf-card-row">{shelf.films.slice(0, 10).map((film) => { const book = bookFor(film); return <span key={film.key} className="shelf-card-spine"><MovieSpine film={{ ...book, id: film.key }} design={shelf.design} /></span>; })}</span>
          </span>
          <span className="shelf-card-text">
            <strong>{shelf.title.trim() || "Untitled shelf"}</strong>
            <span className="shelf-card-meta">{countOf(shelf.films.length)}{showVisibility && <> · <Icon aria-hidden="true" /> {shelf.visibility === "link" ? "Link only" : label}</>}</span>
            {note && <span className="shelf-card-by">{note(shelf)}</span>}
            {shelf.description.trim() && <span className="shelf-card-about">{shelf.description}</span>}
          </span>
        </button></li>;
      })}
      {children}
    </ul>
  );
}

/** The owner's shelves, on their profile and under their top ten. */
export function MyShelves({ curated, bookFor, onOpen, onNew, onExplore }: { curated: CuratedShelves; bookFor: BookFor; onOpen: (id: string) => void; onNew: () => void; onExplore: () => void }) {
  const full = curated.shelves.length >= SHELVES_MAX;
  // Nothing can be made before the saved shelves have been read.
  if (!curated.loaded) return null;
  return (
    <section className="home-section my-shelves" aria-labelledby="my-shelves-title">
      <div className="home-section-heading"><div><p className="eyebrow">Curated by you</p><h2 id="my-shelves-title">Curated shelves</h2></div>{curated.shelves.length > 0 && !full && <button type="button" onClick={onNew}>New shelf</button>}</div>
      {curated.shelves.length ? <ShelfCards shelves={curated.shelves} bookFor={bookFor} onOpen={onOpen} showVisibility /> : <button type="button" className="shelf-card-new" onClick={onNew}>
        <Plus aria-hidden="true" /><span><strong>Make your first shelf</strong><small>Gather films around an idea, like Perfect Midnight Movies or Best Slipcovers, and give them a cabinet of their own.</small></span>
      </button>}
      {full && <p className="results-note">That&rsquo;s {SHELVES_MAX} shelves, the most there can be.</p>}
      <button type="button" className="show-all" onClick={onExplore}>Explore other people&rsquo;s shelves</button>
    </section>
  );
}

/** Someone else's public shelves, on their page. */
export function PublicShelves({ username, name, signedIn, bookFor, onOpen }: { username: string; name: string; signedIn: boolean; bookFor: BookFor; onOpen: (id: string) => void }) {
  const [shelves, setShelves] = useState<CuratedShelf[]>([]);
  useEffect(() => {
    let live = true;
    cloudApi.publicShelves(username, signedIn).then((found) => { if (live) setShelves(found); }).catch(() => undefined);
    return () => { live = false; };
  }, [username, signedIn]);
  if (!shelves.length) return null;
  return (
    <section className="home-section" aria-labelledby="public-shelves-title">
      <div className="home-section-heading"><div><p className="eyebrow">Curated by {name}</p><h2 id="public-shelves-title">Curated shelves</h2></div></div>
      <ShelfCards shelves={shelves} bookFor={bookFor} onOpen={onOpen} />
    </section>
  );
}

// ---- One shelf in its cabinet, as everyone sees it.
function ShelfDisplay({ shelf, bookFor, byline, renderCover, onOpenFilm, editing, children }: {
  shelf: CuratedShelf;
  bookFor: BookFor;
  byline: ReactNode;
  renderCover: RenderCover;
  onOpenFilm: (key: string) => void;
  editing?: { onMove: (key: string, by: -1 | 1) => void; onRemove: (key: string) => void; onLight: (on: boolean) => void };
  children?: ReactNode;
}) {
  // Numbered by their place on this shelf (Archive spines print it).
  const books = shelf.films.map((film, index) => ({ ...bookFor(film), catalogue: index + 1 }));
  return (
    <section className="site-frame is-den shared-cabinet curated-cabinet" data-shelf-theme={shelf.theme} aria-labelledby="curated-title">
      <div className="den-page">
        <header className="den-header">
          <h1 id="curated-title">{shelf.title.trim() || "Untitled shelf"}</h1>
          <p>{byline}</p>
          {shelf.description.trim() && <div className="curated-about">{shelf.description}</div>}
          <span className="den-ornament" aria-hidden="true" />
        </header>
        <DisplayShelf books={books} label={shelf.title.trim() || "Untitled shelf"} bookends={plated(shelf)} design={shelf.design} onOpenFilm={onOpenFilm} renderCover={renderCover}
          onLight={editing?.onLight} onMove={editing?.onMove} onRemove={editing?.onRemove} emptyHint={editing ? "Add films below and they’ll stand here." : "Nothing on this shelf yet."} />
        {books.length > 0 && <ShelfStats books={books} />}
        {children}
      </div>
    </section>
  );
}

/** A shelf opened from its link, by anyone. */
export function SharedShelfPage({ id, signedIn, myName, owned, onExplore, onEdit, bookFor, renderCover, onOpenFilm, onOpenUser, onStart, onSignIn }: {
  id: string;
  signedIn: boolean;
  bookFor: BookFor;
  renderCover: RenderCover;
  onOpenFilm: (key: string) => void;
  onOpenUser: (username: string) => void;
  onStart: () => void;
  onSignIn: () => void;
  myName: string;
  /** Films in this device's collection. */
  owned: Set<string>;
  onExplore: () => void;
  onEdit: (id: string) => void;
}) {
  const [found, setFound] = useState<cloudApi.OpenShelf | null | "loading">("loading");
  const [error, setError] = useState("");
  useEffect(() => {
    let live = true;
    cloudApi.openShelf(id, signedIn).then((answer) => { if (live) { setFound(answer); setError(""); } }).catch((problem) => { if (live) setError(cloudApi.friendlyError(problem)); });
    return () => { live = false; };
  }, [id, signedIn]);
  if (error) return <section className="people-page"><h1>This shelf didn&rsquo;t open</h1><p className="account-error" role="alert">{error}</p></section>;
  if (found === "loading") return <section className="people-page" aria-busy="true"><p className="people-empty">Loading…</p></section>;
  if (!found) return (
    <section className="people-page"><h1>This shelf isn&rsquo;t shared</h1><p className="people-empty">Its owner has made it private or taken it down.</p>
      <div className="shared-actions"><Button type="button" variant="outline" onClick={onStart}>Look around Shelf</Button></div></section>
  );
  const { shelf, username, displayName, profileOpen } = found;
  const name = displayName || username;
  const mine = Boolean(username) && username === myName;
  const missing = shelf.films.filter((film) => !owned.has(film.key));
  const have = shelf.films.length - missing.length;
  return (
    <div className="curated-page">
      <div className="curated-top">
        <button type="button" className="detail-back-link" onClick={onExplore}><ArrowLeft aria-hidden="true" /> Explore</button>
        {mine ? <button type="button" className="follow-button following" onClick={() => onEdit(id)}><Pencil aria-hidden="true" /> Edit your shelf</button> : <SaveButton id={id} signedIn={signedIn} onSignIn={onSignIn} />}
      </div>
      <ShelfDisplay shelf={shelf} bookFor={bookFor} renderCover={renderCover} onOpenFilm={onOpenFilm}
        byline={<>By {profileOpen ? <button type="button" className="curated-by" onClick={() => onOpenUser(username)}>{name}</button> : name} · {countOf(shelf.films.length)}</>} />
      {!mine && owned.size > 0 && shelf.films.length > 0 && <section className="curated-missing" aria-labelledby="curated-missing-title">
        <h2 id="curated-missing-title">{missing.length ? `You own ${have} of ${shelf.films.length}` : "You own every film here"}</h2>
        {missing.length > 0 && <><p>{have ? "The ones you’re missing:" : "All new to your collection:"}</p>
          <FilmTiles films={missing.map((film) => ({ key: film.key, title: film.title, year: film.year, poster: renderCover(bookFor(film)) }))} onOpenFilm={onOpenFilm} /></>}
      </section>}
      {!signedIn && <section className="shared-invite" aria-labelledby="curated-invite-title">
        <h2 id="curated-invite-title">Got a shelf of your own?</h2>
        <p>Catalogue your discs and tapes and curate shelves like this one. It&rsquo;s free, and you can try it with {TRIAL_LIMIT} films before you sign up.</p>
        <div className="shared-actions"><Button type="button" onClick={onStart}>Start your shelf</Button><Button type="button" variant="outline" onClick={onSignIn}>Sign in</Button></div>
      </section>}
    </div>
  );
}

// Keeps someone else's shelf under Explore, Saved.
function SaveButton({ id, signedIn, onSignIn }: { id: string; signedIn: boolean; onSignIn: () => void }) {
  const [saved, setSaved] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    if (!signedIn) return;
    let live = true;
    cloudApi.keepShelf(id, null).then((value) => { if (live) setSaved(value); }).catch(() => undefined);
    return () => { live = false; };
  }, [id, signedIn]);
  // Until the app knows whether it is saved, or where it can't be.
  if (signedIn && saved === null) return null;
  return <span className="save-shelf">
    {error && <span className="account-error" role="alert">{error}</span>}
    <button type="button" className={`follow-button${saved ? " following" : ""}`} aria-pressed={signedIn ? Boolean(saved) : undefined} disabled={busy} onClick={async () => {
      if (!signedIn) { onSignIn(); return; }
      setBusy(true); setError("");
      try {
        const next = await cloudApi.keepShelf(id, !saved);
        if (next === null || next === saved) setError("That didn’t save. You can keep up to 300 shelves.");
        else setSaved(next);
      } catch (problem) { setError(cloudApi.friendlyError(problem)); } finally { setBusy(false); }
    }}>{saved ? <BookmarkCheck aria-hidden="true" /> : <Bookmark aria-hidden="true" />} {saved ? "Saved" : "Save shelf"}</button>
  </span>;
}

// ---- The owner's page for a shelf: look at it, share it, change it.
type Library = { title: string; year: number; director: string }[];

export function CuratedShelfPage({ id, curated, account, bookFor, bookForLibrary, owned, films, renderCover, onOpenFilm, onBack, onAccount }: {
  id: string;
  curated: CuratedShelves;
  account: CloudAccount;
  bookFor: BookFor;
  bookForLibrary: (film: Library[number]) => ShelfBook;
  /** What they own, newest first. */
  owned: ShelfBook[];
  films: Library;
  renderCover: RenderCover;
  onOpenFilm: (key: string) => void;
  onBack: () => void;
  onAccount: () => void;
}) {
  const shelf = curated.find(id);
  // A shelf with nothing on it opens ready to fill.
  const [editing, setEditing] = useState<boolean | null>(null);
  const [asking, setAsking] = useState(false);
  if (!curated.loaded) return <section className="people-page" aria-busy="true"><p className="people-empty">Loading…</p></section>;
  if (!shelf) return <section className="people-page"><button type="button" className="detail-back-link" onClick={onBack}><ArrowLeft aria-hidden="true" /> Profile</button><h1>That shelf isn&rsquo;t here</h1><p className="people-empty">It may have been removed, or it’s on another account.</p></section>;
  const open = editing ?? !shelf.films.length;
  const change = (patch: Parameters<CuratedShelves["change"]>[1]) => {
    // Once anything is changed, only Done closes the editor.
    if (editing === null) setEditing(open);
    curated.change(id, patch);
  };
  const move = (key: string, by: -1 | 1) => change((current) => {
    const list = [...current.films], from = list.findIndex((film) => film.key === key), to = from + by;
    if (from < 0 || to < 0 || to >= list.length) return {};
    [list[from], list[to]] = [list[to], list[from]];
    return { films: list };
  });
  const takeOff = (key: string) => change((current) => ({ films: current.films.filter((film) => film.key !== key) }));
  return (
    <div className="curated-page">
      <button type="button" className="detail-back-link" onClick={onBack}><ArrowLeft aria-hidden="true" /> Profile</button>
      <ShelfDisplay shelf={shelf} bookFor={bookFor} renderCover={renderCover} onOpenFilm={onOpenFilm} byline={`${VISIBILITY[shelf.visibility].label} · ${countOf(shelf.films.length)}`}
        editing={open ? { onMove: move, onRemove: takeOff, onLight: (light) => change((current) => ({ bookends: { ...current.bookends, light } })) } : undefined}>
        <div className="curated-toggle"><button type="button" aria-expanded={open} aria-controls="curated-editor" onClick={() => setEditing(!open)}>{open ? <><Check aria-hidden="true" /> Done</> : <><Pencil aria-hidden="true" /> Edit shelf</>}</button></div>
        {open && <div id="curated-editor" className="curated-editor">
          <div className="curated-fields">
            <label className="curated-field"><span>Title</span><input type="text" value={shelf.title} maxLength={TITLE_MAX} placeholder="Perfect Midnight Movies" autoComplete="off" onChange={(event) => change({ title: event.target.value })} /></label>
            <label className="curated-field"><span>What ties them together</span><textarea value={shelf.description} maxLength={DESCRIPTION_MAX} rows={3} onChange={(event) => change({ description: event.target.value })} /></label>
          </div>
          <FilmPicker shelf={shelf} owned={owned} films={films} bookFor={bookFor} bookForLibrary={bookForLibrary} renderCover={renderCover}
            onAdd={(book) => change((current) => current.films.length >= SHELF_FILMS || current.films.some((film) => film.key === book.key) ? {} : { films: [...current.films, filmFromBook(book)] })}
            onRemove={takeOff} onMove={move} onArrange={(list) => change({ films: list })} />
          <fieldset className="den-themes">
            <legend>Cabinet</legend>
            <div className="den-theme-options">{SHELF_LOOKS.map(([look, label]) => <label key={look} className="den-theme-option"><input type="radio" name="curated-look" value={look} checked={shelf.theme === look} onChange={() => change({ theme: look })} /><span className={`den-theme-swatch ${look}`} aria-hidden="true" />{label}</label>)}</div>
          </fieldset>
          <fieldset className="den-themes">
            <legend>Spines</legend>
            <div className="den-theme-options">{SPINE_DESIGNS.map((option) => <label key={option.id} className="den-theme-option plain"><input type="radio" name="curated-spines" value={option.id} checked={shelf.design === option.id} onChange={() => change({ design: option.id })} />{option.name}</label>)}</div>
          </fieldset>
          <BookendPicker value={shelf.bookends} onChange={(patch) => change((current) => ({ bookends: { ...current.bookends, ...patch } }))} />
          {asking ? <div className="curated-remove" role="group" aria-label="Remove this shelf"><p>Remove this shelf? The films stay in your collection.{shelf.visibility !== "private" ? " Its link will stop working." : ""}</p><button type="button" className="danger" onClick={() => { curated.remove(id); onBack(); }}>Remove shelf</button><button type="button" onClick={() => setAsking(false)}>Keep it</button></div>
            : <button type="button" className="curated-remove-ask" onClick={() => setAsking(true)}><Trash2 aria-hidden="true" /> Remove shelf</button>}
        </div>}
      </ShelfDisplay>
      <ShareShelf shelf={shelf} curated={curated} account={account} onAccount={onAccount} />
      {curated.message && <p className="account-error" role="alert">{curated.message}</p>}
    </div>
  );
}

// Who can see it, and its link.
function ShareShelf({ shelf, curated, account, onAccount }: { shelf: CuratedShelf; curated: CuratedShelves; account: CloudAccount; onAccount: () => void }) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  // The choice is made in the shelf, then sent before the link is offered.
  const [send, setSend] = useState(0);
  const sync = curated.sync;
  useEffect(() => {
    if (!send) return;
    let live = true;
    void sync().then((ok) => { if (live) { setBusy(false); if (!ok) setMessage("Not saved to your account yet. Check your connection; it will be sent when you’re back online."); } });
    return () => { live = false; };
  }, [send, sync]);
  if (!account.configured) return null;
  const url = curatedLinkFor(shelf.id);
  return (
    <section className="settings-panel curated-share" aria-labelledby="curated-share-title">
      <h2 id="curated-share-title">Who can see this shelf</h2>
      {!account.user ? <><p>Only you. Sharing a shelf needs a free account.</p><div className="backup-actions"><Button type="button" onClick={onAccount}>Create account</Button></div></>
        : curated.status === "unavailable" ? <p className="account-notice">Only you. Sharing shelves isn&rsquo;t switched on for this app yet.</p> : <>
          <fieldset className="curated-visibility" disabled={busy}>
            <legend className="sr-only">Who can see this shelf</legend>
            {(["private", "link", "public"] as const).map((value) => { const { label, detail, Icon } = VISIBILITY[value]; return <label key={value} className={shelf.visibility === value ? "selected" : ""}>
              <input type="radio" name="curated-visibility" checked={shelf.visibility === value} onChange={() => { setBusy(true); setMessage(""); curated.change(shelf.id, { visibility: value }); setSend((count) => count + 1); }} />
              <Icon aria-hidden="true" /><span><strong>{label}</strong><small>{detail}</small></span></label>; })}
          </fieldset>
          {shelf.visibility !== "private" && <>
            <p className="account-privacy">People see the title, description, films and their editions, and your name. They see this even if your collection is private. Never what you paid, what anything is worth, or your notes.</p>
            <div className="backup-actions"><Button type="button" disabled={busy} onClick={async () => setMessage(await shareLink(url))}><Share2 aria-hidden="true" /> {busy ? "Saving…" : "Share link"}</Button><Button type="button" variant="outline" disabled={busy} onClick={async () => setMessage(await copyLink(url))}><Link2 aria-hidden="true" /> Copy</Button></div>
          </>}
        </>}
      <p role="status" className="shelf-link-status">{message}</p>
    </section>
  );
}

const ORDERS: [string, (a: ShelfFilm, b: ShelfFilm) => number][] = [
  ["A–Z", (a, b) => a.title.replace(/^(the|a|an) /i, "").localeCompare(b.title.replace(/^(the|a|an) /i, ""))],
  ["Oldest first", (a, b) => (a.year ?? 9999) - (b.year ?? 9999)],
  ["Newest first", (a, b) => (b.year ?? 0) - (a.year ?? 0)],
];

function FilmPicker({ shelf, owned, films, bookFor, bookForLibrary, renderCover, onAdd, onRemove, onMove, onArrange }: {
  shelf: CuratedShelf;
  owned: ShelfBook[];
  films: Library;
  bookFor: BookFor;
  bookForLibrary: (film: Library[number]) => ShelfBook;
  renderCover: RenderCover;
  onAdd: (book: ShelfBook) => void;
  onRemove: (key: string) => void;
  onMove: (key: string, by: -1 | 1) => void;
  onArrange: (films: ShelfFilm[]) => void;
}) {
  const [term, setTerm] = useState("");
  const needle = useDeferredValue(term);
  const input = useRef<HTMLInputElement>(null);
  const on = useMemo(() => new Set(shelf.films.map((film) => film.key)), [shelf.films]);
  const full = shelf.films.length >= SHELF_FILMS;
  // Your own copies first, then the rest of the library.
  const choices = useMemo(() => {
    if (needle.trim().length < 2) return owned.filter((book) => !on.has(book.key)).slice(0, 8).map((book) => ({ book, mine: true }));
    const mine = searchFilms(owned.map((book) => ({ ...book, year: book.year ?? 0 })), needle, 6);
    const known = new Set(mine.map((book) => book.key));
    return [...mine.map((book) => ({ book: { ...book, year: book.year || undefined } as ShelfBook, mine: true })), ...searchFilms(films, needle, 8).map((film) => ({ book: bookForLibrary(film), mine: false })).filter(({ book }) => !known.has(book.key))].slice(0, 8);
  }, [needle, owned, films, on, bookForLibrary]);
  return (
    <section className="curated-films" aria-labelledby="curated-films-title">
      <h2 id="curated-films-title">Films <small>{shelf.films.length} of {SHELF_FILMS}</small></h2>
      {full ? <p className="curated-hint">This shelf is full. Take one off to add another.</p> : <>
        <label className="curated-search"><Search aria-hidden="true" /><span className="sr-only">Find a film to add</span><input ref={input} type="search" value={term} onChange={(event) => setTerm(event.target.value)} placeholder="Find a film to add" autoComplete="off" />{term && <button type="button" aria-label="Clear" onClick={() => { setTerm(""); input.current?.focus(); }}><X aria-hidden="true" /></button>}</label>
        {choices.length > 0 ? <ul className="curated-choices" aria-label={needle.trim().length < 2 ? "From your collection" : "Matching films"}>
          {choices.map(({ book, mine }) => { const there = on.has(book.key); return <li key={book.key}><button type="button" disabled={there} onClick={() => onAdd(book)}>
            <span className="curated-cover" aria-hidden="true">{renderCover(book)}</span>
            <span className="curated-name"><strong>{book.title}</strong><small>{[book.year, there ? "on this shelf" : mine ? book.format || "yours" : "not in your collection"].filter(Boolean).join(" · ")}</small></span>
            {there ? <Check aria-hidden="true" /> : <Plus aria-hidden="true" />}<span className="sr-only">{there ? "Already added" : "Add"}</span></button></li>; })}
        </ul> : needle.trim().length > 1 && <p className="curated-hint">No film by that name in the library or your collection.</p>}
      </>}
      {shelf.films.length > 1 && <div className="curated-arrange" role="group" aria-label="Put in order"><span>Order</span>{ORDERS.map(([label, by]) => <button key={label} type="button" onClick={() => onArrange([...shelf.films].sort(by))}>{label}</button>)}</div>}
      {shelf.films.length > 0 && <ol className="curated-order" aria-label="On this shelf, left to right">
        {shelf.films.map((film, index) => <li key={film.key}>
          <span className="curated-cover" aria-hidden="true">{renderCover(bookFor(film))}</span>
          <span className="curated-name"><strong>{film.title}</strong><small>{film.year}</small></span>
          <button type="button" disabled={!index} onClick={() => onMove(film.key, -1)} aria-label={`Move ${film.title} earlier`}><ArrowUp aria-hidden="true" /></button>
          <button type="button" disabled={index === shelf.films.length - 1} onClick={() => onMove(film.key, 1)} aria-label={`Move ${film.title} later`}><ArrowDown aria-hidden="true" /></button>
          <button type="button" onClick={() => onRemove(film.key)} aria-label={`Take ${film.title} off`}><X aria-hidden="true" /></button>
        </li>)}
      </ol>}
    </section>
  );
}

