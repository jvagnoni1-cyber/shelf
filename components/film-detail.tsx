"use client";

import type { ReactNode } from "react";
import { Bookmark, Check, ExternalLink, Package, Plus } from "lucide-react";

import { Accession, DetailBack, DetailMissing, PosterTile, type PosterFilm } from "@/components/detail-shared";
import { Button } from "@/components/ui/button";
import { CopyPanel } from "@/components/your-copy";
import { StarRating } from "@/components/star-rating";
import type { FilmReference } from "@/app/film-library";
import { conditionLabel } from "@/lib/conditions";
import { dayText } from "@/lib/copy-details";
import { ownedFilms } from "@/lib/owned-films";
import { filmKey } from "@/lib/film-keys";
import { regionLabel } from "@/lib/regions";
import { ROLE_ORDER, catalogueNumber, creditsSource, filmPeople, getCredits, posterVariants, similarFilms } from "@/lib/people";
import { useFilmCredits } from "@/lib/use-credits";
import { countLabel, type DiscItem, type ShelfStatus } from "@/lib/shelf-types";
import { moviePosterDbSearchUrl } from "@/lib/poster-search";

export function FilmDetail({
  filmId,
  items,
  ratingOf,
  inTopFour,
  onRate,
  onToggleTopFour,
  onBack,
  onOpenFilm,
  onOpenPerson,
  onAddEdition,
  onEditItem,
  onEditCopy,
  onReturned,
  onMarkWatched,
  accessionFor,
  chosenPoster,
  onChoosePoster,
  renderPoster,
}: {
  filmId: string;
  items: DiscItem[];
  ratingOf: (editionId: string) => number;
  inTopFour: boolean;
  onRate: (editionId: string, value: number) => void;
  onToggleTopFour: () => void;
  onBack: () => void;
  onOpenFilm: (key: string) => void;
  onOpenPerson: (slug: string) => void;
  onAddEdition: (film: FilmReference, status: ShelfStatus) => void;
  onEditItem: (item: DiscItem) => void;
  onEditCopy: (id: string) => void;
  onReturned: (id: string) => void;
  onMarkWatched: (watched: string | undefined) => void;
  accessionFor: (item: DiscItem) => number | undefined;
  chosenPoster?: string;
  onChoosePoster: (path: string | null) => void;
  renderPoster: (film: PosterFilm) => ReactNode;
}) {
  const creditsLoaded = useFilmCredits(filmId);
  const editions = items.filter((item) => filmKey(item.title, item.year) === filmId);
  const mine = ownedFilms(items).find((entry) => entry.key === filmId);
  const boxes = mine?.copies.filter((copy) => copy.inBox).map((copy) => copy.item) ?? [];
  // A film typed in by hand is not in the library: build its page from the edition.
  const own = editions[0];
  const details = filmPeople(filmId, own ? { title: own.title, year: own.year ?? 0, director: own.director || "", genre: own.genre || "", artworkUrl: own.cover || own.artworkUrl } : mine ? { title: mine.title, year: mine.year ?? 0, director: "", genre: "", artworkUrl: "" } : undefined);
  if (!details) return <DetailMissing onBack={onBack} />;

  const { film, directors, cast, crew } = details;
  const credits = getCredits(filmId);
  // The library's own poster first, then the bundled alternates.
  const posterChoices = [film.artworkUrl, ...posterVariants(filmId)].filter((path): path is string => Boolean(path?.startsWith("/posters/")));
  const activePoster = chosenPoster && posterChoices.includes(chosenPoster) ? chosenPoster : posterChoices[0];
  const similar = similarFilms(filmId, 12);
  const crewGroups = ROLE_ORDER.filter((role) => role !== "Director" && role !== "Cast")
    .map((role) => ({ role, members: crew.filter((member) => member.role === role) }))
    .filter((group) => group.members.length > 0);

  return (
    <article className="detail-page film-detail">
      <DetailBack onBack={onBack} />

      <header className="detail-hero">
        <div className="detail-poster">
          {renderPoster(film)}
          <Accession kind="cat" number={catalogueNumber(filmId)} />
          <a className="poster-search-link" href={moviePosterDbSearchUrl(film.title, film.year)} target="_blank" rel="noreferrer">
            Alternate posters on MoviePosterDB<ExternalLink aria-hidden="true" />
          </a>
        </div>
        <div className="detail-copy">
          <p className="eyebrow">Film</p>
          <h1 className="detail-title">{film.title}</h1>
          <p className="detail-meta">{[film.year, film.genre].filter(Boolean).join(" · ")}</p>
          {film.discs?.length ? <p className="detail-discs" aria-label="Released on">{film.discs.map((format) => <span key={format} className="disc-format">{format}</span>)}</p> : null}
          {directors.length > 0 && (
            <p className="detail-credit">
              Directed by{" "}
              {directors.map((director, index) => (
                <span key={director.slug}>
                  {index > 0 && ", "}
                  <button type="button" className="inline-link" onClick={() => onOpenPerson(director.slug)}>{director.name}</button>
                </span>
              ))}
            </p>
          )}

          <div className="detail-actions">
            <Button type="button" variant="outline" onClick={onToggleTopFour}>
              {inTopFour ? "Remove from your shelf" : "Add to your shelf"}
            </Button>
            <Button type="button" onClick={() => onAddEdition(film, "owned")}>
              <Plus aria-hidden="true" /> Add to collection
            </Button>
            <Button type="button" variant="outline" onClick={() => onAddEdition(film, "wanted")}>
              <Bookmark aria-hidden="true" /> Add to wantlist
            </Button>
          </div>
        </div>
      </header>

      <section className="detail-section" aria-labelledby="editions-heading">
        <h2 id="editions-heading" className="section-label">Your editions</h2>
        {editions.some((item) => item.status === "owned") && <p className="edition-rating-note">Stars rate your copy, not the film: the picture, extras, packaging and condition.</p>}
        {editions.length > 0 ? (
          <ul className="edition-list">
            {editions.map((item) => (
              <li key={item.id} className="edition-card">
                <div>
                  {item.status === "owned" && <Accession kind="acc" number={accessionFor(item)} />}
                  <strong>{item.edition || item.format || "Edition"}</strong>
                  <span>
                    {[item.status === "wanted" ? "Wantlist" : "Collection", item.label, item.country, item.pressingYear, item.discCount && countLabel(item), item.format, item.packaging, item.region && regionLabel(item.region), conditionLabel(item)]
                      .filter(Boolean)
                      .join(" · ")}
                  </span>
                  {item.extras && <small>{item.extras.split("\n").map((line) => line.trim()).filter(Boolean).join(" · ")}</small>}
                  {item.status === "owned" && <StarRating value={ratingOf(item.id)} onChange={(value) => onRate(item.id, value)} label={`your ${item.edition || item.format || "copy"} of ${film.title}`} />}
                </div>
                <Button type="button" variant="ghost" size="sm" onClick={() => onEditItem(item)}>Edit</Button>
                {item.status === "owned" && <CopyPanel item={item} title={film.title} onEdit={() => onEditCopy(item.id)} onReturn={() => onReturned(item.id)} />}
              </li>
            ))}
          </ul>
        ) : !boxes.length && (
          <p className="detail-empty">Not on your shelf yet.</p>
        )}
        {boxes.map((box) => <button key={box.id} type="button" className="in-box" onClick={() => onOpenFilm(filmKey(box.title, box.year))}><Package aria-hidden="true" /> In your box set <strong>{box.title}</strong></button>)}
        {mine && <button type="button" className="seen-toggle" aria-pressed={Boolean(mine.watched)} onClick={() => onMarkWatched(mine.watched ? undefined : "yes")}><Check aria-hidden="true" /> {!mine.watched ? "Mark as watched" : mine.watched === "yes" ? "Watched" : `Watched ${dayText(mine.watched)}`}</button>}
      </section>

      {posterChoices.length > 1 && (
        <section className="detail-section" aria-labelledby="posters-heading">
          <h2 id="posters-heading" className="section-label">Posters</h2>
          <p className="detail-empty">Choose the poster Shelf shows for this film. Your choice is saved on this device.</p>
          <div className="poster-choices">
            {posterChoices.map((path, index) => (
              <button
                key={path}
                type="button"
                className={path === activePoster ? "poster-choice selected" : "poster-choice"}
                aria-pressed={path === activePoster}
                aria-label={`${index === 0 ? "Default" : `Alt ${index}`} poster for ${film.title}`}
                onClick={() => onChoosePoster(index === 0 ? null : path)}
              >
                <img src={path} alt="" loading="lazy" />
                <span>{index === 0 ? "Default" : `Alt ${index}`}</span>
              </button>
            ))}
          </div>
        </section>
      )}

      <section className="detail-section" aria-labelledby="cast-heading">
        <h2 id="cast-heading" className="section-label">Cast</h2>
        {!creditsLoaded && <p className="detail-empty">Loading cast…</p>}
        {creditsLoaded && !credits && <p className="detail-empty">No cast listed for this film yet.</p>}
        {credits && cast.length === 0 && <p className="detail-empty">No cast listed for this film.</p>}
        {cast.length > 0 && (
          <ol className="credit-list">
            {cast.map((member, index) => (
              <li key={`${member.slug}-${index}`}>
                <button type="button" className="inline-link" onClick={() => onOpenPerson(member.slug)}>{member.name}</button>
                {member.character && <span className="credit-role"> as {member.character}</span>}
              </li>
            ))}
          </ol>
        )}
      </section>

      {crewGroups.length > 0 && (
        <section className="detail-section" aria-labelledby="crew-heading">
          <h2 id="crew-heading" className="section-label">Crew</h2>
          <div className="crew-groups">
            {crewGroups.map((group) => (
              <div key={group.role} className="crew-group">
                <h3>{group.role}</h3>
                <ul className="credit-list">
                  {group.members.map((member, index) => (
                    <li key={`${member.slug}-${member.job}-${index}`}>
                      <button type="button" className="inline-link" onClick={() => onOpenPerson(member.slug)}>{member.name}</button>
                      <span className="credit-role"> {member.job}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>
      )}

      {similar.length > 0 && (
        <section className="detail-section" aria-labelledby="similar-heading">
          <h2 id="similar-heading" className="section-label">More like this</h2>
          <div className="poster-grid">
            {similar.map((other) => (
              <PosterTile key={other.key} film={other} catalogueNumber={catalogueNumber(other.key)} onOpen={() => onOpenFilm(other.key)} renderPoster={renderPoster} />
            ))}
          </div>
        </section>
      )}

      {creditsSource() && (
        <p className="attribution">Cast and crew from TMDB. This product uses the TMDB API but is not endorsed or certified by TMDB.</p>
      )}
    </article>
  );
}
