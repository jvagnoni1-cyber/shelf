"use client";

import { ArrowRight, Check, Dices, MapPin, Search } from "lucide-react";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { dayText, today } from "../lib/copy-details";
import { filmKey, normaliseTitle } from "../lib/film-keys";
import { atHome, findDoubles, pickFilm, type Doubles, type OwnedFilm } from "../lib/owned-films";
import type { DiscItem } from "../lib/shelf-types";
import { DetailBack } from "./detail-shared";
import { Button } from "./ui/button";
import { NativeSelect, NativeSelectOption } from "./ui/native-select";

type RenderFilm = (film: OwnedFilm) => ReactNode;
const PAGE = 48;
const copyLine = (item: DiscItem) => [item.label, item.format, item.edition].filter(Boolean).join(" · ");

// #/tonight: something to watch from what is on the shelf, and which films
// have been watched.
export function TonightPage({ films, genreOf, renderCover, onMark, onOpenFilm, onBack }: {
  films: OwnedFilm[];
  genreOf: (film: OwnedFilm) => string;
  renderCover: RenderFilm;
  onMark: (key: string, watched: string | undefined) => void;
  onOpenFilm: (key: string) => void;
  onBack: () => void;
}) {
  const [unseen, setUnseen] = useState(true);
  const [genre, setGenre] = useState("All");
  const [format, setFormat] = useState("All");
  const [recent, setRecent] = useState<string[]>([]);
  const [picked, setPicked] = useState("");
  // Covers flicked past on the way to the pick.
  const [flick, setFlick] = useState<OwnedFilm[]>([]);
  const [list, setList] = useState<"unseen" | "seen">("unseen");
  const [term, setTerm] = useState("");
  const [shown, setShown] = useState(PAGE);

  const home = useMemo(() => films.filter((film) => atHome(film).length), [films]);
  const genres = useMemo(() => [...new Set(home.map(genreOf).filter(Boolean))].sort(), [home, genreOf]);
  const formats = useMemo(() => [...new Set(home.flatMap((film) => atHome(film).map(({ item }) => item.format)).filter(Boolean))].sort(), [home]);
  const pool = home.filter((film) => (!unseen || !film.watched) && (genre === "All" || genreOf(film) === genre) && (format === "All" || atHome(film).some(({ item }) => item.format === format)));
  const film = films.find((entry) => entry.key === picked);
  const copy = film && (atHome(film).find(({ item }) => format === "All" || item.format === format) ?? atHome(film)[0]);

  useEffect(() => {
    if (!flick.length) return;
    const timer = window.setTimeout(() => setFlick((current) => current.slice(1)), 95);
    return () => window.clearTimeout(timer);
  }, [flick]);

  function pick() {
    const next = pickFilm(pool, recent);
    if (!next) return;
    setPicked(next.key);
    setRecent((current) => [...current.filter((key) => key !== next.key), next.key].slice(-Math.min(20, Math.max(1, pool.length - 1))));
    if (pool.length > 2 && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const at = Math.floor(Math.random() * pool.length);
      setFlick(Array.from({ length: Math.min(9, pool.length) }, (_, index) => pool[(at + index) % pool.length]));
    }
  }

  const seen = films.filter((entry) => entry.watched).length;
  const needle = normaliseTitle(term);
  const listed = films.filter((entry) => Boolean(entry.watched) === (list === "seen") && (!needle || normaliseTitle(entry.title).includes(needle))).sort((a, b) => a.title.localeCompare(b.title));
  return (
    <section className="tonight-page" aria-labelledby="tonight-title">
      <DetailBack onBack={onBack} />
      <header><p className="eyebrow">From your shelf</p><h1 id="tonight-title">What are we watching?</h1></header>
      {!films.length ? <p className="people-empty">Add some films to your collection, then let Shelf choose one.</p> : <>
        <div className="tonight-stage">
          <div className={flick.length ? "tonight-case flicking" : "tonight-case"} aria-hidden="true">{flick.length ? renderCover(flick[0]) : film ? renderCover(film) : <span className="tonight-blank"><Dices /></span>}</div>
          <div className="tonight-text" aria-live="polite" aria-busy={flick.length > 0}>
            {film && !flick.length ? <>
              <h2>{film.title}</h2>
              <p>{[film.year, genreOf(film)].filter(Boolean).join(" · ")}</p>
              {copy && <p className="tonight-copy">{copyLine(copy.item)}{copy.inBox && ` · in ${copy.item.title}`}</p>}
              {copy?.item.copy?.place && <p className="tonight-copy"><MapPin aria-hidden="true" /> {copy.item.copy.place}</p>}
              {film.watched && <p className="tonight-copy"><Check aria-hidden="true" /> {film.watched === "yes" ? "Watched" : `Watched ${dayText(film.watched)}`}</p>}
              <div className="shared-actions">
                {film.watched !== today() && <Button type="button" onClick={() => onMark(film.key, today())}>We watched it</Button>}
                <Button type="button" variant="outline" onClick={() => onOpenFilm(film.key)}>Open film</Button>
              </div>
            </> : <p className="people-empty">{flick.length ? "Choosing…" : pool.length ? `${pool.length} ${pool.length === 1 ? "film" : "films"} to choose from.` : unseen && home.length ? "Nothing unwatched fits that. Try including films you’ve watched." : "Nothing at home fits that."}</p>}
          </div>
          <div className="tonight-controls">
            <label className="tonight-check"><input type="checkbox" checked={unseen} onChange={(event) => setUnseen(event.target.checked)} /> Only ones I haven&rsquo;t watched</label>
            <NativeSelect aria-label="Genre" value={genre} onChange={(event) => setGenre(event.target.value)}><NativeSelectOption value="All">Any genre</NativeSelectOption>{genres.map((value) => <NativeSelectOption key={value} value={value}>{value}</NativeSelectOption>)}</NativeSelect>
            <NativeSelect aria-label="Format" value={format} onChange={(event) => setFormat(event.target.value)}><NativeSelectOption value="All">Any format</NativeSelectOption>{formats.map((value) => <NativeSelectOption key={value} value={value}>{value}</NativeSelectOption>)}</NativeSelect>
            <button type="button" className="tonight-pick" disabled={!pool.length || flick.length > 0} onClick={pick}><Dices aria-hidden="true" /> {picked ? "Pick again" : "Pick a film"}</button>
          </div>
        </div>

        <section aria-labelledby="seen-title" className="tonight-list">
          <h2 id="seen-title">Watched and not</h2>
          <p className="people-empty">{seen ? `You’ve watched ${seen} of your ${films.length} films.` : "Mark the ones you’ve seen, and the picks will skip them."} Only you see this.</p>
          <div className="people-tabs" role="group" aria-label="Show">
            <button type="button" aria-pressed={list === "unseen"} onClick={() => { setList("unseen"); setShown(PAGE); }}>Not watched yet {films.length - seen}</button>
            <button type="button" aria-pressed={list === "seen"} onClick={() => { setList("seen"); setShown(PAGE); }}>Watched {seen}</button>
          </div>
          <div className="search-box people-search"><Search aria-hidden="true" /><input type="search" value={term} onChange={(event) => { setTerm(event.target.value); setShown(PAGE); }} placeholder="Find one of your films" aria-label="Find one of your films" /></div>
          {listed.length ? <ul className="public-grid seen-grid">{listed.slice(0, shown).map((entry) => <li key={entry.key}>
            <button type="button" onClick={() => onOpenFilm(entry.key)}>{renderCover(entry)}<strong>{entry.title}</strong><span>{[entry.year, entry.watched && entry.watched !== "yes" && dayText(entry.watched)].filter(Boolean).join(" · ")}</span></button>
            <button type="button" className="seen-toggle" aria-pressed={Boolean(entry.watched)} aria-label={`Watched: ${entry.title}`} onClick={() => onMark(entry.key, entry.watched ? undefined : "yes")}><Check aria-hidden="true" /> Watched</button>
          </li>)}</ul> : <p className="people-empty">{term ? "No film by that name here." : list === "seen" ? "Nothing marked yet." : "You’ve watched the lot."}</p>}
          {listed.length > shown && <button type="button" className="show-all" onClick={() => setShown((count) => count + PAGE)}>Show more</button>}
        </section>
      </>}
    </section>
  );
}

// #/doubles: films owned more than once, or wanted and already in a box.
export function DoublesPage({ items, renderCover, onOpenFilm, onEditBox, onBack }: { items: DiscItem[]; renderCover: RenderFilm; onOpenFilm: (key: string) => void; onEditBox: (id: string) => void; onBack: () => void }) {
  const doubles = useMemo(() => findDoubles(items), [items]);
  const boxes = items.filter((item) => item.status === "owned" && (item.copy?.films || item.format === "Box Set")).sort((a, b) => Number(Boolean(a.copy?.films)) - Number(Boolean(b.copy?.films)) || a.title.localeCompare(b.title));
  const none = !doubles.boxed.length && !doubles.copies.length && !doubles.wanted.length;
  const row = (film: OwnedFilm, lines: string[]) => <li key={film.key}><button type="button" className="loan-film" onClick={() => onOpenFilm(film.key)}>{renderCover(film)}<span><strong>{film.title}{film.year ? ` (${film.year})` : ""}</strong>{lines.map((line, index) => <small key={index}>{line}</small>)}</span><ArrowRight aria-hidden="true" /></button></li>;
  const lines = (film: OwnedFilm) => film.copies.map(({ item, inBox }) => inBox ? `In ${item.title}${item.format ? ` · ${item.format}` : ""}` : copyLine(item) || "A copy");
  const groups: [keyof Doubles, string, string][] = [["boxed", "In a box set and again", "The box covers these, so the other copy may be one to pass on."], ["copies", "More than one copy", "Different editions, or the same one twice."]];
  return (
    <section className="tonight-page" aria-labelledby="doubles-title">
      <DetailBack onBack={onBack} />
      <header><p className="eyebrow">Your collection</p><h1 id="doubles-title">Doubles and box sets</h1></header>
      {none && <p className="people-empty">No film is on your shelf twice{boxes.some((box) => !box.copy?.films) ? ", as far as Shelf can tell. List what’s in your box sets to be sure." : "."}</p>}
      {doubles.wanted.length > 0 && <section aria-labelledby="doubles-wanted"><h2 id="doubles-wanted">Wanted, but you have it</h2><p className="people-empty">These are on your wantlist and already in a box you own.</p>
        <ul className="loan-list">{doubles.wanted.map(({ item, box }) => row({ key: ownKey(item), title: item.title, year: item.year, copies: [{ item, inBox: false }] }, [`In ${box.title}`]))}</ul></section>}
      {groups.map(([id, title, about]) => doubles[id].length > 0 && <section key={id} aria-labelledby={`doubles-${id}`}><h2 id={`doubles-${id}`}>{title}</h2><p className="people-empty">{about}</p><ul className="loan-list">{(doubles[id] as OwnedFilm[]).map((film) => row(film, lines(film)))}</ul></section>)}
      <section aria-labelledby="doubles-boxes"><h2 id="doubles-boxes">Your box sets</h2>
        {boxes.length ? <ul className="loan-list">{boxes.map((box) => <li key={box.id}><span className="loan-film"><span><strong>{box.title}</strong><small>{box.copy?.films ? `${box.copy.films.length} ${box.copy.films.length === 1 ? "film" : "films"}: ${box.copy.films.map((film) => film.title).join(", ")}` : "Not listed yet"}</small></span></span><button type="button" className="show-all" aria-label={`${box.copy?.films ? "Edit" : "List films"}: ${box.title}`} onClick={() => onEditBox(box.id)}>{box.copy?.films ? "Edit" : "List films"}</button></li>)}</ul>
          : <p className="people-empty">None yet. Save an edition with the format Box Set and it appears here. For any other edition, open the film and choose &ldquo;Tell its story&rdquo; to list what&rsquo;s inside.</p>}
      </section>
    </section>
  );
}
const ownKey = (item: DiscItem) => filmKey(item.title, item.year);
