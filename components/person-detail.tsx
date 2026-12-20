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

  // Each film once, under the person's main role on it.
  const groups = ROLE_ORDER.map((role) => ({ role, films: person.films.filter((film) => film.roles[0] === role) })).filter((group) => group.films.length > 0);
  const counts = ROLE_ORDER.map((role) => ({ role, count: person.films.filter((film) => film.roles.includes(role)).length })).filter((entry) => entry.count > 0);
  const filmCount = person.films.length;

  return (
    <article className="detail-page person-detail">
      <DetailBack onBack={onBack} />

      <header className="detail-hero">
        <div className="detail-copy">
          <p className="eyebrow">Person</p>
          <h1 className="detail-title">{person.name}</h1>
          <p className="detail-meta">{filmCount ? [`${filmCount} ${filmCount === 1 ? "film" : "films"}`, ...counts.map((entry) => `${entry.count} as ${entry.role.toLowerCase()}`)].join(" · ") : "No films in the library yet"}</p>
        </div>
      </header>

      {groups.map((group) => (
        <section key={group.role} className="detail-section" aria-labelledby={`role-${group.role}`}>
          <h2 id={`role-${group.role}`} className="section-label">{group.role}</h2>
          <div className="poster-grid">
            {group.films.map((film) => (
              <PosterTile
                key={film.key}
                film={film}
                catalogueNumber={catalogueNumber(film.key)}
                onOpen={() => onOpenFilm(film.key)}
                renderPoster={renderPoster}
                caption={filmCaption(film.roles, film.character)}
              />
            ))}
          </div>
        </section>
      ))}
    </article>
  );
}

// "as Larry Sportello" for an actor; "Also writer · producer" for other jobs.
function filmCaption(roles: string[], character?: string): ReactNode {
  const others = roles.slice(1).map((role) => (role === "Cast" ? (character ? `cast as ${character}` : "cast") : role.toLowerCase()));
  if (roles[0] === "Cast") return character ? <em>as {character}</em> : null;
  if (!others.length) return null;
  return <em>Also {others.join(" · ")}</em>;
}
