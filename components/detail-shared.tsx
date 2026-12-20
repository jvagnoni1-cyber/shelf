"use client";

import { ArrowLeft } from "lucide-react";
import type { ReactNode } from "react";

import { Button } from "@/components/ui/button";

// Minimal film shape the poster renderer needs. Keeps this module free of
// the page's cover code.
export type PosterFilm = { title: string; year?: number; artworkUrl?: string };

export function DetailBack({ onBack }: { onBack: () => void }) {
  return (
    <Button type="button" variant="ghost" size="sm" className="detail-back" onClick={onBack}>
      <ArrowLeft aria-hidden="true" /> Back
    </Button>
  );
}

export function DetailMissing({ onBack }: { onBack: () => void }) {
  return (
    <article className="detail-page">
      <DetailBack onBack={onBack} />
      <p className="detail-empty">That page is not in the library.</p>
    </article>
  );
}

// Card-catalogue number printed under a cover. "acc" is the order an edition
// joined the user's collection; "cat" is the film's place in the reference library.
export function Accession({ kind, number, as: Tag = "p" }: { kind: "acc" | "cat"; number?: number; as?: "p" | "span" }) {
  return (
    <Tag className={`accession accession-${kind}`}>
      <abbr title={kind === "acc" ? "Accession number" : "Catalogue number"}>{kind === "acc" ? "Acc. No." : "Cat. No."}</abbr>
      <span className="accession-leader" aria-hidden="true" />
      <span className="accession-number">{number ? String(number).padStart(4, "0") : "—"}</span>
    </Tag>
  );
}

export function PosterTile({ film, onOpen, renderPoster, caption, catalogueNumber }: { film: PosterFilm; onOpen: () => void; renderPoster: (film: PosterFilm) => ReactNode; caption?: ReactNode; catalogueNumber?: number }) {
  return (
    <button type="button" className="poster-tile" onClick={onOpen}>
      {renderPoster(film)}
      {catalogueNumber ? <Accession kind="cat" number={catalogueNumber} as="span" /> : null}
      <span className="poster-caption">
        <strong>{film.title}</strong>
        {film.year ? <small>{film.year}</small> : null}
        {caption}
      </span>
    </button>
  );
}
