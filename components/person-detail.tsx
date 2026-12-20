"use client";

import type { ReactNode } from "react";
import { DetailBack, DetailMissing, PosterTile, type PosterFilm } from "@/components/detail-shared";
import { ROLE_ORDER, catalogueNumber, getPerson } from "@/lib/people";
import { useCredits } from "@/lib/use-credits";

export function PersonDetail({
  slug,
  onBack,
  onOpenFilm,
  renderPoster,
}: {
  slug: string;
  onBack: () => void;
  onOpenFilm: (key: string) => void;
  renderPoster: (film: PosterFilm) => ReactNode;
}) {
  const creditsLoaded = useCredits();
  const person = getPerson(slug);
  if (!person && !creditsLoaded) {
    return (
      <article className="detail-page person-detail">
        <DetailBack onBack={onBack} />
        <p className="detail-empty">Loading…</p>
      </article>
    );
  }
  if (!person) return <DetailMissing onBack={onBack} />;

  const groups = ROLE_ORDER.map((role) => ({ role, films: person.films.filter((film) => film.role === role) })).filter((group) => group.films.length > 0);

  return (
    <article className="detail-page person-detail">
      <DetailBack onBack={onBack} />

      <header className="detail-hero">
        <div className="detail-copy">
          <p className="eyebrow">Person</p>
          <h1 className="detail-title">{person.name}</h1>
          <p className="detail-meta">{groups.map((group) => `${group.films.length} as ${group.role.toLowerCase()}`).join(" · ") || "No films in the library yet"}</p>
        </div>
      </header>

      {groups.map((group) => (
        <section key={group.role} className="detail-section" aria-labelledby={`role-${group.role}`}>
          <h2 id={`role-${group.role}`} className="section-label">{group.role}</h2>
          <div className="poster-grid">
            {group.films.map((film) => (
              <PosterTile
                key={`${film.key}-${film.role}-${film.job ?? ""}`}
                film={film}
                catalogueNumber={catalogueNumber(film.key)}
                onOpen={() => onOpenFilm(film.key)}
                renderPoster={renderPoster}
                caption={film.character ? <em>as {film.character}</em> : null}
              />
            ))}
          </div>
        </section>
      ))}
    </article>
  );
}
