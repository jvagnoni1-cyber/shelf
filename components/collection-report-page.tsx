"use client";

import { Plus, Share2 } from "lucide-react";
import { useMemo, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { FORMAT_COLOURS, OTHER_COLOUR, leader, packBubbles, type CollectionReport } from "@/lib/collection-report";
import { conditionLabel } from "@/lib/conditions";
import { useFaces } from "@/lib/faces";
import type { DiscItem } from "@/lib/shelf-types";
import { DetailBack } from "./detail-shared";

const FACES = 6;
const BUBBLES = 8;
const LABELS = 6;
const BOX = 340; // the bubbles' own units: about a phone's width
const plural = (count: number, one: string) => `${count.toLocaleString("en-AU")} ${count === 1 ? one : `${one}s`}`;
const share = (count: number, total: number) => { const value = (count / total) * 100; return value < 1 ? "under 1%" : `${Math.round(value)}%`; };

export function CollectionReportPage({ report, name, onBack, onAdd, onFormat, onDirector, onGenre, onOpenItem, renderCover }: {
  report: CollectionReport;
  name: string;
  onBack: () => void;
  onAdd: () => void;
  onFormat: (format: string) => void;
  onDirector: (name: string) => void;
  onGenre: (genre: string) => void;
  onOpenItem: (item: DiscItem) => void;
  renderCover: (item: DiscItem) => ReactNode;
}) {
  // Anyone with two films or more; in a small collection, whoever is there.
  const regulars = report.directors.filter((person) => person.count > 1);
  const directors = (regulars.length ? regulars : report.directors).slice(0, FACES);
  const topGenre = leader(report.genres);
  const faces = useFaces(directors.map((person) => person.key));
  const { bubbles, height } = useMemo(() => packBubbles(report.genres.slice(0, BUBBLES), BOX, 78), [report.genres]);
  // A name goes inside its bubble only when it fits; the rest are listed below.
  const fits = (bubble: { name: string; r: number }) => bubble.r > 23 && bubble.name.length * 6.7 < bubble.r * 1.8;
  const listed = [...bubbles.filter((bubble) => !fits(bubble)), ...report.genres.slice(BUBBLES)];
  const tallest = Math.max(1, ...report.decades.map((row) => row.count));
  const topLabel = report.labels[0]?.count ?? 1;
  const [sharing, setSharing] = useState(false);
  const [message, setMessage] = useState("");

  async function shareImage() {
    setSharing(true);
    setMessage("");
    try {
      const { reportImage } = await import("@/lib/report-image");
      const file = new File([await reportImage(report, name, faces)], "collectors-report.png", { type: "image/png" });
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file] });
      } else {
        const url = URL.createObjectURL(file);
        const link = document.createElement("a");
        link.href = url;
        link.download = file.name;
        link.click();
        setTimeout(() => URL.revokeObjectURL(url), 10_000);
        setMessage("Saved as collectors-report.png.");
      }
    } catch (error) {
      // Closing the share sheet is not a failure.
      if (!(error instanceof DOMException && error.name === "AbortError")) setMessage("The picture could not be made. Please try again.");
    } finally {
      setSharing(false);
    }
  }

  if (!report.editions) return (
    <section className="report-page" aria-labelledby="report-title">
      <DetailBack onBack={onBack} />
      <header className="report-hero"><h1 id="report-title">Collector&rsquo;s report</h1><p>Your formats, directors, decades and genres will show here once you add something you own.</p></header>
      <div><Button type="button" onClick={onAdd}><Plus aria-hidden="true" /> Add your first title</Button></div>
    </section>
  );

  return (
    <section className="report-page" aria-labelledby="report-title">
      <DetailBack onBack={onBack} />
      <header className="report-hero">
        <div>
          <h1 id="report-title">Collector&rsquo;s report</h1>
          <p>{report.headline || `What ${plural(report.editions, "edition")} say about you.`}</p>
        </div>
        <Button type="button" variant="outline" onClick={shareImage} disabled={sharing}><Share2 aria-hidden="true" /> {sharing ? "Making picture…" : "Share as picture"}</Button>
      </header>
      <p className="report-message" role="status">{message}</p>

      <dl className="report-figures">
        <div><dt>{report.editions === 1 ? "Edition" : "Editions"}</dt><dd>{report.editions.toLocaleString("en-AU")}</dd></div>
        <div><dt>{report.films === 1 ? "Film" : "Films"}</dt><dd>{report.films.toLocaleString("en-AU")}</dd></div>
        <div><dt>{report.directorCount === 1 ? "Director" : "Directors"}</dt><dd>{report.directorCount.toLocaleString("en-AU")}</dd></div>
      </dl>

      <section className="report-block" aria-labelledby="report-formats">
        <h2 id="report-formats">Formats</h2>
        <div className="report-format-bar" aria-hidden="true">
          {report.formats.map((row) => <span key={row.name} title={`${row.name}: ${row.count} (${share(row.count, report.editions)})`} style={{ flexGrow: row.count, background: FORMAT_COLOURS[row.name] ?? OTHER_COLOUR }} />)}
        </div>
        <ul className="report-legend">
          {report.formats.map((row) => {
            const body = <><span className="report-swatch" aria-hidden="true" style={{ background: FORMAT_COLOURS[row.name] ?? OTHER_COLOUR }} /><span>{row.name}</span><strong>{row.count.toLocaleString("en-AU")}</strong><small>{share(row.count, report.editions)}</small></>;
            return <li key={row.name}>{row.name === "Other" ? <div>{body}</div> : <button type="button" onClick={() => onFormat(row.name)}>{body}</button>}</li>;
          })}
        </ul>
      </section>

      {directors.length > 0 && <section className="report-block" aria-labelledby="report-directors">
        <h2 id="report-directors">{regulars.length ? "Directors you keep coming back to" : "Directors"}</h2>
        <ol className="report-directors">
          {directors.map((person) => <li key={person.key}>
            <button type="button" onClick={() => onDirector(person.name)}>
              <span className="report-face" aria-hidden="true">{faces[person.key] ? <img src={faces[person.key]} alt="" width={144} height={144} /> : person.name.split(/\s+/).map((word) => word[0]).slice(0, 2).join("")}</span>
              <strong>{person.name}</strong>
              <span>{plural(person.count, "film")}</span>
            </button>
          </li>)}
        </ol>
      </section>}

      {report.decades.length > 0 && <section className="report-block" aria-labelledby="report-decades">
        <h2 id="report-decades">Decades</h2>
        <ol className="report-decades">
          {report.decades.map((row) => <li key={row.decade} title={`${row.decade}s: ${plural(row.count, "film")}`}>
            <span className="report-decade-count">{row.count || ""}</span>
            <span className="report-decade-bar" aria-hidden="true" style={{ height: `${(row.count / tallest) * 132}px` }} />
            <span className="report-decade-name">{row.decade}<span className="sr-only">s: {plural(row.count, "film")}</span></span>
          </li>)}
        </ol>
      </section>}

      {bubbles.length > 0 && <section className="report-block" aria-labelledby="report-genres">
        <h2 id="report-genres">Genres</h2>
        <div className="report-bubbles" style={{ aspectRatio: `${BOX} / ${Math.ceil(height)}` }}>
          {bubbles.map((bubble) => <button
            key={bubble.name} type="button" className={bubble.name === topGenre ? "report-bubble top" : "report-bubble"} onClick={() => onGenre(bubble.name)}
            title={`${bubble.name}: ${plural(bubble.count, "film")}`}
            style={{ left: `${((bubble.x - bubble.r) / BOX) * 100}%`, top: `${((bubble.y - bubble.r) / height) * 100}%`, width: `${((bubble.r * 2) / BOX) * 100}%` }}
          >{fits(bubble) ? <><span>{bubble.name}</span><strong>{bubble.count}</strong></> : <><span className="sr-only">{bubble.name}</span>{bubble.r > 11 ? <strong>{bubble.count}</strong> : <span className="sr-only">{bubble.count}</span>}</>}</button>)}
        </div>
        {listed.length > 0 && <ul className="report-also" aria-label="More genres">{listed.map((row) => <li key={row.name}><button type="button" onClick={() => onGenre(row.name)}>{row.name} <strong>{row.count}</strong></button></li>)}</ul>}
      </section>}

      {report.labels.length > 0 && <section className="report-block" aria-labelledby="report-labels">
        <h2 id="report-labels">Labels</h2>
        <ol className="report-labels">
          {report.labels.slice(0, LABELS).map((row) => <li key={row.name}><span>{row.name}</span><span className="report-label-track" aria-hidden="true"><span style={{ width: `${(row.count / topLabel) * 100}%` }} /></span><strong>{row.count}</strong></li>)}
        </ol>
        {report.unlabelled > 0 && <p className="report-note">{plural(report.unlabelled, "edition")} with no label recorded.</p>}
      </section>}

      {report.best.length > 0 && <section className="report-block" aria-labelledby="report-best">
        <h2 id="report-best">Your best copies</h2>
        <ol className="report-best">
          {report.best.map(({ item, stars }) => <li key={item.id}><button type="button" onClick={() => onOpenItem(item)}>
            <span className="report-best-cover" aria-hidden="true">{renderCover(item)}</span>
            <strong>{item.title}</strong>
            <span>{[item.format, conditionLabel(item)].filter(Boolean).join(" · ")}</span>
            <span aria-label={`${stars} out of 5 stars`}>★ {stars.toFixed(1)}</span>
          </button></li>)}
        </ol>
      </section>}
      <p className="report-note">Formats and labels count every copy. Directors, decades and genres count each film once. Portraits from TMDB.</p>
    </section>
  );
}
