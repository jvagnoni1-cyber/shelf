"use client";

import { Check } from "lucide-react";
import { MovieSpine, SPINE_DESIGNS, caseInfo, type SpineDesign, type SpineFilm } from "./movie-spine";

// Settings → Shelf appearance: each design shown on the person's own films.
// Choosing one changes how cases look on every shelf, at once; the collection
// itself is never touched.
export function ShelfAppearance({ design, onChange, films }: { design: SpineDesign; onChange: (design: SpineDesign) => void; films: SpineFilm[] }) {
  return (
    <section className="settings-panel" aria-labelledby="settings-appearance">
      <div><h2 id="settings-appearance">Shelf appearance</h2><p>How the cases look on your shelves. Changes apply straight away and follow your account to other devices.</p></div>
      <fieldset className="spine-design-options">
        <legend className="sr-only">Spine design</legend>
        {SPINE_DESIGNS.map((option) => (
          <label key={option.id} className="spine-design-option">
            <input type="radio" name="spine-design" value={option.id} checked={design === option.id} onChange={() => onChange(option.id)} />
            <span className="spine-preview" aria-hidden="true">
              {films.map((film) => <span key={film.id} className="spine-preview-case" style={{ "--wk": caseInfo(film).thickness } as React.CSSProperties}><MovieSpine design={option.id} film={film} /></span>)}
            </span>
            <span className="spine-design-name"><strong>{option.name}</strong><span>{option.blurb}</span></span>
            <span className="spine-check" aria-hidden="true"><Check /></span>
          </label>
        ))}
      </fieldset>
    </section>
  );
}
