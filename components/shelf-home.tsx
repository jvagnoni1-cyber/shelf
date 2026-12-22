"use client";

import { ArrowRight, Check, ChevronLeft, ChevronRight, Dices } from "lucide-react";
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { dayText, isOverdue, today } from "../lib/copy-details";
import { atHome, dailyPick, facesOut, pickFilm, shelfWindow, sortTitle, type OwnedFilm } from "../lib/owned-films";
import type { DiscItem } from "../lib/shelf-types";
import { dateText } from "../lib/upcoming";
import { CasePull, usePulled, type Placement } from "./case-pull";
import type { UpcomingDisc } from "./coming-soon";
import type { StackBook } from "./library-stacks";
import { caseInfo, MovieSpine, type SpineDesign } from "./movie-spine";

// Home for someone with a collection (12.49): their own films on wooden
// shelves. The first runs A to Z with the newest facing out in its place; the
// second is what they haven't watched, with tonight's pick facing out.

const SHELF_SIZE = 50;
const byTitle = (a: { title: string }, b: { title: string }) => sortTitle(a.title).localeCompare(sortTitle(b.title));

// Standing on the shelf in front of its own slot, and never under the header.
const onTheShelf: Placement = (home, size, layer) => ({
  left: Math.min(Math.max(home.x + home.w / 2 - size.w / 2, 12), Math.max(12, layer.width - size.w - 12)),
  top: Math.max(home.y + home.h - size.h, Math.min(84 - layer.top, home.y)),
});

function ShelfRow({ label, books, faces, focus, design, renderCover, onOpenFilm, hint, end }: {
  label: string;
  books: StackBook[];
  faces: Set<string>;
  /** The case to have in view. */
  focus?: string;
  design: SpineDesign;
  renderCover: (book: StackBook) => ReactNode;
  onOpenFilm: (key: string) => void;
  hint: ReactNode;
  end?: ReactNode;
}) {
  const { out, openKey, toggle, putBack, settled } = usePulled();
  const row = useRef<HTMLOListElement>(null);
  const spines = useRef(new Map<string, HTMLButtonElement>());
  const [longer, setLonger] = useState(false);
  const open = books.find((book) => book.id === openKey && !faces.has(book.id));

  useLayoutEffect(() => {
    const node = row.current;
    const target = node?.querySelector<HTMLElement>("[data-focus]");
    if (node && target) node.scrollLeft = target.offsetLeft - (node.clientWidth - target.offsetWidth) * 0.45;
  }, [focus]);
  useEffect(() => {
    const node = row.current;
    if (!node || typeof ResizeObserver === "undefined") return;
    const watcher = new ResizeObserver(() => setLonger(node.scrollWidth > node.clientWidth + 4));
    watcher.observe(node);
    return () => watcher.disconnect();
  }, [books.length]);
  useEffect(() => {
    if (!openKey) return;
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") putBack(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [openKey]); // eslint-disable-line react-hooks/exhaustive-deps

  const slide = (way: number) => row.current?.scrollBy({ left: way * row.current.clientWidth * 0.8, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  return (
    <div className="sh-row">
      <div className="sh-board">
        <ol ref={row} className="sh-run" aria-label={label}>
          {books.map((book) => faces.has(book.id)
            ? <li key={book.id} className="sh-face" data-focus={book.id === focus || undefined}><button type="button" onClick={() => onOpenFilm(book.key)}><span className="sr-only">Open {book.title}{book.year ? ` (${book.year})` : ""}</span>{renderCover(book)}</button></li>
            : <li key={book.id} className={`stacks-spine ms-on${out.some((entry) => entry.key === book.id) ? " selected" : ""}`} style={{ "--wk": caseInfo(book).thickness } as CSSProperties}>
              <button type="button" aria-pressed={book.id === openKey} onClick={() => toggle(book.id)} ref={(node) => { if (node) spines.current.set(book.id, node); else spines.current.delete(book.id); }}>
                <span className="sr-only">{book.title}{book.year ? ` (${book.year})` : ""}{book.format ? `, ${book.format}` : ""}</span>
                <MovieSpine design={design} film={book} />
              </button>
            </li>)}
          {end && <li className="sh-end">{end}</li>}
        </ol>
        {longer && <span className="sh-slide"><button type="button" aria-label={`Back along: ${label}`} onClick={() => slide(-1)}><ChevronLeft aria-hidden="true" /></button><button type="button" aria-label={`Further along: ${label}`} onClick={() => slide(1)}><ChevronRight aria-hidden="true" /></button></span>}
      </div>
      {out.map((entry) => {
        const book = books.find((candidate) => candidate.id === entry.key);
        return book && <CasePull key={entry.key} film={book} design={design} cover={renderCover(book)} from={() => spines.current.get(entry.key)}
          width={(layer) => Math.min(210, Math.max(150, layer * 0.45))} place={onTheShelf} closing={entry.closing} onPutBack={putBack} onSettled={() => settled(entry.key)} />;
      })}
      <div className="sh-says" aria-live="polite">
        {open ? <p className="sh-pulled"><span><strong>{open.title}</strong>{[open.year, open.label, open.format].filter(Boolean).join(", ")}</span><button type="button" onClick={() => onOpenFilm(open.key)}>Open film</button><button type="button" onClick={putBack}>Put it back</button></p> : hint}
      </div>
    </div>
  );
}

export function ShelfHome({ owned, films, design, bookOf, bookOfFilm, renderCover, loans, arriving, onOpenFilm, onMark, onTonight, onAll, onTopTen, onSignIn, onSoon, children }: {
  owned: DiscItem[];
  films: OwnedFilm[];
  design: SpineDesign;
  bookOf: (item: DiscItem) => StackBook;
  bookOfFilm: (film: OwnedFilm) => StackBook;
  renderCover: (book: StackBook) => ReactNode;
  loans: DiscItem[];
  /** Films on the wantlist with a release date ahead. */
  arriving: UpcomingDisc[];
  onOpenFilm: (key: string) => void;
  onMark: (key: string, watched: string | undefined) => void;
  onTonight: () => void;
  onAll: () => void;
  onTopTen: () => void;
  onSignIn?: () => void;
  onSoon: () => void;
  /** Friends, releases and news. */
  children?: ReactNode;
}) {
  const shelf = useMemo(() => {
    const sorted = [...owned].sort((a, b) => byTitle(a, b) || a.addedAt - b.addedAt);
    let newest = 0;
    sorted.forEach((item, index) => { if (item.addedAt > sorted[newest].addedAt) newest = index; });
    const items = shelfWindow(sorted, newest, SHELF_SIZE);
    const at = items.indexOf(sorted[newest]);
    return { newest: sorted[newest], books: items.map(bookOf), faces: new Set(items.filter((_, index) => facesOut(sorted.length, index, at)).map((item) => item.id)) };
  }, [owned, bookOf]);

  const [choice, setChoice] = useState("");
  const [recent, setRecent] = useState<string[]>([]);
  const home = useMemo(() => films.filter((film) => atHome(film).length).sort(byTitle), [films]);
  const pool = useMemo(() => { const fresh = home.filter((film) => !film.watched); return fresh.length ? fresh : home; }, [home]);
  const tonight = home.find((film) => film.key === choice) ?? dailyPick(pool, today());
  const row = useMemo(() => {
    if (!tonight) return [];
    // Just marked as watched, it stays up until another is picked.
    const all = pool.includes(tonight) ? pool : [...pool, tonight].sort(byTitle);
    return shelfWindow(all, all.indexOf(tonight), SHELF_SIZE).map(bookOfFilm);
  }, [pool, tonight, bookOfFilm]);
  const copy = tonight && atHome(tonight)[0];
  const others = pool.some((film) => film.key !== tonight?.key);
  function pickAnother() {
    const next = pickFilm(pool.filter((film) => film.key !== tonight?.key), recent);
    if (!next || !tonight) return;
    setRecent((current) => [...current, tonight.key].slice(-Math.min(20, Math.max(1, pool.length - 2))));
    setChoice(next.key);
  }

  const due = [...loans].sort((a, b) => (a.copy?.lent?.due || "9999").localeCompare(b.copy?.lent?.due || "9999")).slice(0, 3);
  const notes = due.length > 0 || arriving.length > 0;
  return (
    <div className="shelf-home">
      <section aria-labelledby="sh-title">
        <div className="sh-say">
          <h1 id="sh-title">{films.length.toLocaleString("en-AU")} {films.length === 1 ? "film" : "films"} on the shelf</h1>
          <p className="sh-links"><button type="button" onClick={onAll}>All my films</button><button type="button" onClick={onTopTen}>My top ten</button>{onSignIn && <button type="button" onClick={onSignIn}>Sign in</button>}</p>
        </div>
        <ShelfRow label="Your films, A to Z" books={shelf.books} faces={shelf.faces} focus={shelf.newest.id} design={design} renderCover={renderCover} onOpenFilm={onOpenFilm}
          hint={<p>{shelf.newest.title} is your latest.{shelf.faces.size < shelf.books.length && " Tap a spine to pull it out."}</p>}
          end={owned.length > shelf.books.length ? <button type="button" onClick={onAll}>See all {owned.length.toLocaleString("en-AU")} <ArrowRight aria-hidden="true" /></button> : undefined} />
      </section>

      {tonight && films.length > 2 && <section aria-labelledby="sh-tonight">
        <h2 id="sh-tonight">For tonight</h2>
        <ShelfRow label={home.some((film) => !film.watched) ? "Films you haven’t watched" : "Films to watch again"} books={row} faces={new Set([tonight.key])} focus={tonight.key} design={design} renderCover={renderCover} onOpenFilm={onOpenFilm}
          hint={<div className="sh-tonight">
            <h3>{tonight.title}</h3>
            <p>{[tonight.year, copy?.item.format, copy?.inBox && `in ${copy.item.title}`, copy?.item.copy?.place].filter(Boolean).join(", ")}. {tonight.watched ? (tonight.watched === "yes" ? "You’ve watched it." : `Watched ${dayText(tonight.watched)}.`) : "You haven’t watched it yet."}</p>
            <p className="sh-actions">
              {others && <button type="button" className="sh-main" onClick={pickAnother}><Dices aria-hidden="true" /> Pick another</button>}
              {tonight.watched !== today() && <button type="button" onClick={() => { setChoice(tonight.key); onMark(tonight.key, today()); }}><Check aria-hidden="true" /> We watched it</button>}
              <button type="button" onClick={onTonight}>Choose by genre or format</button>
            </p>
          </div>} />
      </section>}

      {notes && <section className="sh-notes" aria-label="Worth knowing">
        <ul>
          {due.map((item) => <li key={item.id}><button type="button" onClick={() => onOpenFilm(bookOf(item).key)}><strong>{item.title} is with {item.copy?.lent?.to}</strong><span>{item.copy?.lent?.due ? `${isOverdue(item.copy.lent) ? "Was due" : "Due"} ${dayText(item.copy.lent.due)}` : item.copy?.lent?.on ? `Since ${dayText(item.copy.lent.on)}` : "On loan"}</span></button></li>)}
          {arriving.slice(0, 3).map((disc) => <li key={disc.id}><button type="button" onClick={onSoon}><strong>{disc.title}, on your wantlist</strong><span>Out {dateText(disc)}</span></button></li>)}
        </ul>
      </section>}
      {children}
    </div>
  );
}
