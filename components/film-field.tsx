"use client";

import { useDeferredValue, useMemo, useRef, useState, type ReactNode } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { searchFilms } from "@/lib/film-search";

type Film = { title: string; year: number; director: string; genre: string };

/** The film an edition is of. Type a few letters and pick it from the
 * library; anything not listed can still be typed in with its year. */
export function FilmField<T extends Film>({ title, year, chosen, films, note, renderCover, onPick, onType }: {
  title: string;
  year: string;
  chosen?: T; // the library film this title and year already name
  films: T[];
  note?: string;
  renderCover: (film: T) => ReactNode;
  onPick: (film: T) => void;
  onType: (value: { title?: string; year?: string }) => void;
}) {
  // A typed title only folds into the card once it is picked.
  const [picked, setPicked] = useState(Boolean(chosen));
  const input = useRef<HTMLInputElement>(null);
  const change = useRef<HTMLButtonElement>(null);
  const term = useDeferredValue(title);
  const hits = useMemo(() => picked ? [] : searchFilms(films, term, 5), [picked, films, term]);

  if (picked && chosen) return (
    <div className="film-chosen">
      <span className="film-chosen-cover" aria-hidden="true">{renderCover(chosen)}</span>
      <div>
        <strong>{chosen.title}</strong>
        <span>{[chosen.year, chosen.director].filter(Boolean).join(" · ")}</span>
        {note && <small role="status">{note}</small>}
      </div>
      <button ref={change} type="button" onClick={() => { setPicked(false); requestAnimationFrame(() => { input.current?.focus(); input.current?.select(); }); }}>Change<span className="sr-only"> film</span></button>
    </div>
  );

  return (
    <div>
      <div className={title ? "field-grid film-fields" : undefined}>
        <div className="form-field"><Label htmlFor="title">Film</Label><Input ref={input} id="title" required autoComplete="off" value={title} onChange={(event) => onType({ title: event.target.value })} placeholder="Start typing a title" /></div>
        {title && <div className="form-field"><Label htmlFor="year">Year</Label><Input id="year" type="number" min="1880" max="2100" inputMode="numeric" value={year} onChange={(event) => onType({ year: event.target.value })} placeholder="1985" /></div>}
      </div>
      {hits.length > 0 && <ul className="scan-film-list film-hits" aria-label="Matching films">
        {hits.map((film) => <li key={`${film.title}-${film.year}`}>
          <button type="button" className="scan-film-option" onClick={() => { onPick(film); setPicked(true); requestAnimationFrame(() => change.current?.focus({ preventScroll: true })); }}>
            <span className="scan-film-cover" aria-hidden="true">{renderCover(film)}</span>
            <span><strong>{film.title}</strong><small>{[film.year, film.director].filter(Boolean).join(" · ")}</small></span>
          </button>
        </li>)}
      </ul>}
      {term.trim().length > 1 && !hits.length && <p className="field-hint">Not in the library. You can still add it: check the title and year.</p>}
      {note && <p className="field-hint" role="status">{note}</p>}
    </div>
  );
}
