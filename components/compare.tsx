"use client";

import { useMemo, useState, type ReactNode } from "react";
import { compareCollections, describeCopies, type ComparedFilm, type Comparison, type Copy } from "../lib/compare";

type RenderPoster = (args: { title: string; year?: number; artworkUrl?: string; cover?: string }) => ReactNode;
const FIRST = 12;

/** Films as posters, a dozen until asked for the rest. */
export function FilmTiles({ films, onOpenFilm }: { films: { key: string; title: string; year?: number; poster: ReactNode; notes?: string[] }[]; onOpenFilm: (key: string) => void }) {
  const [all, setAll] = useState(false);
  return <>
    <ul className="public-grid">{(all ? films : films.slice(0, FIRST)).map((film) => <li key={film.key}><button type="button" onClick={() => onOpenFilm(film.key)}>
      {film.poster}<strong>{film.title}</strong>{(film.notes?.length ? film.notes : [String(film.year ?? "")]).map((note) => <span key={note}>{note}</span>)}
    </button></li>)}</ul>
    {!all && films.length > FIRST && <button type="button" className="show-all" onClick={() => setAll(true)}>Show all {films.length}</button>}
  </>;
}

// On someone's page: what you share, and what each of you has that the other
// is looking for. A list they keep private isn't compared.
export function CompareCollections({ name, mine, theirs, hidden, renderPoster, artworkFor, onOpenFilm }: {
  name: string;
  mine: Copy[];
  theirs: Copy[];
  hidden?: { owned: boolean; wanted: boolean };
  renderPoster: RenderPoster;
  artworkFor: (key: string) => string | undefined;
  onOpenFilm: (key: string) => void;
}) {
  const [chosen, setChosen] = useState<keyof Comparison | null>(null);
  const result = useMemo(() => compareCollections(mine, theirs), [mine, theirs]);
  const groups = ([
    ["both", "You both own"], ["theyHaveYouWant", `${name} has, you want`], ["youHaveTheyWant", `You have, ${name} wants`], ["onlyThem", `Only ${name} has`], ["onlyYou", "Only you have"],
  ] as const).filter(([id]) => result[id].length && !(hidden?.owned && id !== "youHaveTheyWant"));
  if (!groups.length || !mine.length) return null;
  const shown = groups.find(([id]) => id === chosen) ?? groups[0];
  const notes = (film: ComparedFilm) => {
    const yours = describeCopies(film.mine), other = describeCopies(film.theirs);
    if (shown[0] !== "both") return [yours || other || String(film.year ?? "")];
    return yours && yours === other ? [`Both ${yours}`] : [yours && `You: ${yours}`, other && `Them: ${other}`].filter(Boolean);
  };
  return (
    <section className="home-section compare" aria-labelledby="compare-title">
      <div className="home-section-heading"><div><p className="eyebrow">Compare</p><h2 id="compare-title">You and {name}</h2></div></div>
      <div className="people-tabs compare-tabs" role="group" aria-label="Show">{groups.map(([id, label]) => <button key={id} type="button" aria-pressed={shown[0] === id} onClick={() => setChosen(id)}>{label} <strong>{result[id].length}</strong></button>)}</div>
      <FilmTiles key={shown[0]} onOpenFilm={onOpenFilm} films={result[shown[0]].map((film) => {
        const copy = film.theirs.find((entry) => entry.cover || entry.artwork) ?? film.mine.find((entry) => entry.cover || entry.artwork);
        return { ...film, notes: notes(film), poster: renderPoster({ title: film.title, year: film.year, artworkUrl: copy?.artwork || artworkFor(film.key), cover: copy?.cover }) };
      })} />
    </section>
  );
}
