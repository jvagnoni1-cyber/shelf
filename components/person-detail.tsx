"use client";

import type { ReactNode } from "react";
import { DetailBack, DetailMissing, PosterTile, type PosterFilm } from "@/components/detail-shared";
import { ROLE_ORDER, catalogueNumber, getPerson } from "@/lib/people";

const ROLE_WEIGHT: Record<string, number> = { Director: 2, Writer: 1.5, Cast: 1.2 };
import { usePersonCredits } from "@/lib/use-credits";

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
  const creditsLoaded = usePersonCredits(slug);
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

  // The person's roles, most films first (an actor who produced a few of
  // their films is listed as cast first). Directing and writing count for
  // more than producer credits, which are often honorary. Each film appears once, under the
  // first of those roles it includes.
  const counts = ROLE_ORDER.map((role) => ({ role, count: person.films.filter((film) => film.roles.includes(role)).length }))
    .filter((entry) => entry.count > 0)
    .sort((a, b) => b.count * (ROLE_WEIGHT[b.role] ?? 1) - a.count * (ROLE_WEIGHT[a.role] ?? 1) || ROLE_ORDER.indexOf(a.role) - ROLE_ORDER.indexOf(b.role));
  const order = counts.map((entry) => entry.role);
  const mainRole = (roles: string[]) => order.find((role) => roles.includes(role)) ?? roles[0];
  const groups = order.map((role) => ({ role, films: person.films.filter((film) => mainRole(film.roles) === role) })).filter((group) => group.films.length > 0);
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
      {!creditsLoaded && <p className="detail-empty">Loading films…</p>}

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
                caption={filmCaption([mainRole(film.roles), ...film.roles.filter((role) => role !== mainRole(film.roles))], film.character)}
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
  if (roles[0] === "Cast") {
    const parts = [character ? `as ${character}` : "", others.length ? `also ${others.join(" · ")}` : ""].filter(Boolean);
    return parts.length ? <em>{parts.join(" · ")}</em> : null;
  }
  if (!others.length) return null;
  return <em>Also {others.join(" · ")}</em>;
}
