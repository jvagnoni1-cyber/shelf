"use client";

import { ArrowLeft, Bookmark, CalendarClock, Check, Disc3, ExternalLink } from "lucide-react";
import { useMemo, useState, type ReactNode } from "react";
import { collectsLabel } from "../lib/news-match";
import { byMonth, dateText, type Upcoming } from "../lib/upcoming";

// Coming soon: discs announced with a release date, from label news. The film
// opens in Shelf when the library has it; the announcement opens at its source.

export type UpcomingDisc = Upcoming & { mine?: "owned" | "wanted"; filmKey?: string };
type Filter = "all" | "foryou" | "australian" | "4k";
const FILTERS: { id: Filter; name: string }[] = [
  { id: "all", name: "All" }, { id: "foryou", name: "For you" }, { id: "australian", name: "Australian labels" }, { id: "4k", name: "4K" },
];
const EMPTY: Record<Filter, string> = {
  all: "No dated releases right now. New ones appear here as labels announce them.",
  foryou: "Nothing for you yet. Films on your wantlist or in your collection, and labels you collect, show up here.",
  australian: "No dated Australian releases in the news right now. Imprint and Umbrella list theirs at the links below.",
  "4k": "No dated 4K releases right now.",
};

const SHOPS: { region: string; links: { name: string; url: string }[] }[] = [
  { region: "Australia", links: [{ name: "Imprint & Via Vision", url: "https://viavision.com.au/collections/coming-soon" }, { name: "Umbrella", url: "https://shop.umbrellaent.com.au/collections/coming-soon" }] },
  { region: "United Kingdom", links: [{ name: "Arrow", url: "https://www.arrowfilms.com/c/shop/preorders/" }, { name: "Second Sight", url: "https://secondsightfilms.co.uk/" }, { name: "Eureka", url: "https://eurekavideo.co.uk/browse-all/?o=new-releases" }] },
  { region: "United States", links: [{ name: "Criterion", url: "https://www.criterion.com/shop" }, { name: "Vinegar Syndrome", url: "https://vinegarsyndrome.com/collections/preorder" }, { name: "Kino Lorber", url: "https://www.kinolorber.com/" }] },
];

type Status = "idle" | "loading" | "error";
type Cover = (disc: UpcomingDisc) => ReactNode;

export function ComingSoonPage({ discs, status, labels, onBack, onOpenFilm, onWant, renderCover }: {
  discs: UpcomingDisc[] | null;
  status: Status;
  labels: Set<string>;
  onBack: () => void;
  onOpenFilm: (key: string) => void;
  onWant: (disc: UpcomingDisc) => void;
  renderCover: Cover;
}) {
  const [filter, setFilter] = useState<Filter>("all");
  const groups = useMemo(() => byMonth((discs ?? []).filter((disc) => filter === "all"
    || (filter === "australian" && disc.australian)
    || (filter === "4k" && disc.uhd)
    || (filter === "foryou" && (Boolean(disc.mine) || collectsLabel(labels, disc.label))))), [discs, filter, labels]);

  return (
    <section className="soon-page" aria-labelledby="soon-title">
      <button type="button" className="detail-back-link" onClick={onBack}><ArrowLeft aria-hidden="true" /> Home</button>
      <header className="soon-header">
        <h1 id="soon-title">Coming soon</h1>
        <p>New discs the labels have put a date on.</p>
      </header>
      <div className="news-filters" role="group" aria-label="Show">
        {FILTERS.map((option) => <button key={option.id} type="button" aria-pressed={filter === option.id} onClick={() => setFilter(option.id)}>{option.name}</button>)}
      </div>
      {!discs && <p className="news-empty" role="status">{status === "error" ? "Releases could not be loaded. Check your connection and try again." : "Gathering release dates…"}</p>}
      {discs && !groups.length && <p className="news-empty" role="status">{EMPTY[filter]}</p>}

      {groups.map((group) => (
        <section key={group.id} className="soon-month" aria-labelledby={`soon-${group.id}`}>
          <h2 id={`soon-${group.id}`}>{group.name}</h2>
          <ul className="soon-list">
            {group.discs.map((disc) => {
              const name = disc.year ? `${disc.title} (${disc.year})` : disc.title;
              const cover = <span className="soon-cover" aria-hidden="true">{disc.filmKey ? renderCover(disc) : <span className="soon-blank"><Disc3 /></span>}</span>;
              return (
                <li key={disc.id} className="soon-row">
                  {disc.filmKey ? <button type="button" className="soon-cover-button" onClick={() => onOpenFilm(disc.filmKey as string)} aria-label={`Open ${name}`}>{cover}</button> : cover}
                  <div className="soon-text">
                    <strong>{disc.title}{disc.year ? <span> {disc.year}</span> : null}</strong>
                    <span className="soon-meta">{disc.label}{disc.australian ? " · Australia" : ""}{disc.uhd ? " · 4K" : ""}</span>
                    <a href={disc.url} target="_blank" rel="noopener noreferrer">Announcement<ExternalLink aria-hidden="true" /><span className="sr-only"> for {name} (opens in a new tab)</span></a>
                  </div>
                  <div className="soon-side">
                    <span className="soon-date">{dateText(disc)}</span>
                    {disc.mine === "wanted" ? <span className="soon-state"><Check aria-hidden="true" /> On wantlist</span>
                      : <button type="button" className="soon-want" onClick={() => onWant(disc)} aria-label={`Want ${name}`}><Bookmark aria-hidden="true" /> Want</button>}
                    {disc.mine === "owned" && <span className="soon-own">You own a copy</span>}
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      ))}

      <section className="soon-shops" aria-labelledby="soon-shops-title">
        <h2 id="soon-shops-title">Pre-order from the labels</h2>
        <dl>{SHOPS.map((shop) => <div key={shop.region}><dt>{shop.region}</dt><dd>{shop.links.map((link) => <a key={link.name} href={link.url} target="_blank" rel="noopener noreferrer">{link.name}<ExternalLink aria-hidden="true" /><span className="sr-only"> (opens in a new tab)</span></a>)}</dd></div>)}</dl>
      </section>
      <p className="soon-note">Dates come from announcements on Blu-ray.com and are for the label&rsquo;s own country, so they can move. Many overseas Blu-rays are locked to another region. 4K discs play anywhere.</p>
    </section>
  );
}

/** Home: the next few dated discs, films on the wantlist first. */
export function ComingSoonTeaser({ discs, onOpen, renderCover }: { discs: UpcomingDisc[] | null; onOpen: () => void; renderCover: Cover }) {
  // Only films with a poster in the library, so the row is never half blank.
  const next = (discs ?? []).filter((disc) => disc.filmKey);
  const picks = [...next.filter((disc) => disc.mine === "wanted"), ...next.filter((disc) => disc.mine !== "wanted")].slice(0, 6);
  if (!picks.length) return null;
  return (
    <section className="home-section" aria-labelledby="home-soon-title">
      <div className="home-section-heading"><div><p className="eyebrow">From the labels</p><h2 id="home-soon-title">Coming soon</h2></div><button type="button" onClick={onOpen}>See all</button></div>
      <div className="home-picks">
        {picks.map((disc) => <button key={disc.id} type="button" className="home-pick" onClick={onOpen}>
          {renderCover(disc)}
          <span className="home-pick-title">{disc.title}</span>
          <span className="home-pick-meta"><CalendarClock aria-hidden="true" /> {dateText(disc)}</span>
        </button>)}
      </div>
    </section>
  );
}
