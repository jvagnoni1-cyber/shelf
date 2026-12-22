"use client";

import { ChevronLeft, ChevronRight, Film, Lightbulb, LightbulbOff, Plus, X } from "lucide-react";
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { BookendArt, DEFAULT_BOOKENDS, type BookendSettings } from "./bookends";
import { CasePull, usePulled, type Placement } from "./case-pull";
import { DEFAULT_SPINE_DESIGN, MovieSpine, type SpineDesign } from "./movie-spine";

export const SHELF_LIMIT = 10;

export type ShelfBook = {
  key: string;
  title: string;
  year?: number;
  director?: string;
  coverSrc: string; // resolved image used for the spine colour
  format?: string; // the owned edition's format, if any
  label?: string; // the owned edition's label, e.g. "Criterion"
  edition?: string;
  packaging?: string;
  discs?: number;
  catalogue?: number; // acquisition number of the owned edition
};

type SpineStyle = "criterion" | "uhd" | "bluray" | "dvd" | "vhs" | "plain";

export function spineStyleFor(format = "", label = ""): SpineStyle {
  if (/vhs/i.test(format)) return "vhs";
  if (/criterion/i.test(label)) return "criterion";
  if (/4k|uhd/i.test(format)) return "uhd";
  if (/blu/i.test(format)) return "bluray";
  if (/dvd/i.test(format)) return "dvd";
  return "plain";
}

// Every slot is a DVD case tall; shorter cases (Blu-ray, 4K) stand inside it.
const SLOT_HEIGHT = 248;

// Average colour of the cover, sampled from a tiny canvas (posters are on this
// site, so the canvas is never tainted). Falls back to a dark neutral.
const colourCache = new Map<string, string>();
export function useCoverColour(src: string) {
  // The sampled colour is remembered per image; a cached one is used at once.
  const [sampled, setSampled] = useState<{ src: string; colour: string } | null>(null);
  const colour = colourCache.get(src) ?? (sampled?.src === src ? sampled.colour : "");
  useEffect(() => {
    if (!src || colourCache.has(src)) return;
    let cancelled = false;
    const image = new Image();
    image.decoding = "async";
    image.onload = () => {
      try {
        const canvas = document.createElement("canvas");
        canvas.width = 12;
        canvas.height = 18;
        const context = canvas.getContext("2d", { willReadFrequently: true });
        if (!context) return;
        context.drawImage(image, 0, 0, 12, 18);
        const data = context.getImageData(0, 0, 12, 18).data;
        let r = 0, g = 0, b = 0, weight = 0;
        for (let index = 0; index < data.length; index += 4) {
          const red = data[index], green = data[index + 1], blue = data[index + 2];
          // Favour saturated pixels so the spine picks up the poster's colour.
          const saturation = Math.max(red, green, blue) - Math.min(red, green, blue);
          const w = 1 + saturation / 32;
          r += red * w; g += green * w; b += blue * w; weight += w;
        }
        const value = `rgb(${Math.round(r / weight)}, ${Math.round(g / weight)}, ${Math.round(b / weight)})`;
        colourCache.set(src, value);
        if (!cancelled) setSampled({ src, colour: value });
      } catch {
        // Leave the fallback colour.
      }
    };
    image.src = src;
    return () => { cancelled = true; };
  }, [src]);
  return colour;
}

export function isLight(rgb: string) {
  const match = rgb.match(/\d+/g);
  if (!match) return false;
  const [r, g, b] = match.map(Number);
  return 0.299 * r + 0.587 * g + 0.114 * b > 150;
}

function Spine({ book, design, open, away, onToggle, buttonRef }: { book: ShelfBook; design: SpineDesign; open: boolean; away: boolean; onToggle: () => void; buttonRef: (node: HTMLButtonElement | null) => void }) {
  const style = spineStyleFor(book.format, book.label);
  return (
    <li className={`shelf-book spine-${style}${away ? " open" : ""}`} style={{ "--book-h": `${SLOT_HEIGHT}px` } as CSSProperties}>
      <button ref={buttonRef} type="button" className="shelf-book-button" onClick={onToggle} aria-expanded={open}>
        <span className="sr-only">{book.title}{book.year ? ` (${book.year})` : ""}. {open ? "Put back" : "Take off the shelf"}</span>
        <MovieSpine className="book-spine" design={design} film={{ ...book, id: book.key }} />
      </button>
    </li>
  );
}

// In front of its own slot, kept inside the cabinet, feet on the shelf.
const standInCabinet: Placement = (home, size, layer) => ({
  left: Math.min(Math.max(home.x + home.w / 2 - size.w / 2, 12), Math.max(12, layer.width - size.w - 12)),
  top: home.y + home.h - size.h,
});

export function DisplayShelf({
  books,
  onOpenFilm,
  onRemove,
  onMove,
  onBrowse,
  onLight,
  renderCover,
  bookends = DEFAULT_BOOKENDS,
  design = DEFAULT_SPINE_DESIGN,
  ownerName,
  label,
  emptyHint = "Your shelf is empty. Add up to ten films with the Shelf button on any film.",
}: {
  books: ShelfBook[];
  design?: SpineDesign;
  bookends?: BookendSettings;
  onOpenFilm: (key: string) => void;
  // Someone else's shelf: their name, and none of the three below.
  ownerName?: string;
  /** What the row is called, when it isn't someone's ten-film shelf. */
  label?: string;
  emptyHint?: string;
  onRemove?: (key: string) => void;
  onMove?: (key: string, direction: -1 | 1) => void;
  onBrowse?: () => void;
  // Saves the light switch. Without it (someone else's shelf) the switch works
  // for this visit only.
  onLight?: (on: boolean) => void;
  renderCover: (book: ShelfBook) => ReactNode;
}) {
  const { out, openKey, toggle, putBack, settled } = usePulled();
  const openBook = books.find((book) => book.key === openKey) ?? null;
  const openIndex = openBook ? books.indexOf(openBook) : -1;
  const buttons = useRef(new Map<string, HTMLButtonElement>());

  useEffect(() => {
    if (!openKey) return;
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") putBack(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [openKey]); // eslint-disable-line react-hooks/exhaustive-deps

  const [visitorLight, setVisitorLight] = useState<boolean | null>(null);
  const lit = onLight ? bookends.light : visitorLight ?? bookends.light;
  const canAdd = Boolean(onBrowse) && books.length < SHELF_LIMIT;
  // Ten to a cabinet; a longer shelf fills one under another.
  const rows = Array.from({ length: Math.max(1, Math.ceil(books.length / SHELF_LIMIT)) }, (_, tier) => books.slice(tier * SHELF_LIMIT, (tier + 1) * SHELF_LIMIT));
  const slots = books.length + (canAdd ? 1 : 0);

  return (
    <div className="display-shelf">
      {rows.map((row, tier) => <div key={tier} className={`shelf-unit${openBook && row.includes(openBook) ? " has-open" : ""}`} data-light={lit ? "on" : "off"} style={{ "--n": rows.length > 1 ? SHELF_LIMIT : Math.max(slots, 1) } as CSSProperties}>
        <span className="shelf-cab off" aria-hidden="true" />
        <span className="shelf-cab on" aria-hidden="true" />
        <ol className="shelf-row" start={tier * SHELF_LIMIT + 1} aria-label={`${label ?? (ownerName ? `${ownerName}'s shelf` : "Your shelf")}${rows.length > 1 ? `, row ${tier + 1} of ${rows.length}` : ""}`}>
          <li className="shelf-bookend left" aria-hidden="true"><BookendArt design={bookends.left} side="left" /></li>
          {row.map((book) => (
            <Spine
              key={book.key}
              book={book}
              design={design}
              open={book.key === openKey}
              away={out.some((entry) => entry.key === book.key)}
              onToggle={() => toggle(book.key)}
              buttonRef={(node) => { if (node) buttons.current.set(book.key, node); else buttons.current.delete(book.key); }}
            />
          ))}
          {canAdd && tier === rows.length - 1 && (
            <li className="shelf-book shelf-slot">
              <button type="button" className="shelf-add" onClick={onBrowse} aria-label="Add films to your shelf">
                <Plus aria-hidden="true" />
                <span>Add</span>
              </button>
            </li>
          )}
          <li className="shelf-bookend right" aria-hidden="true"><BookendArt design={bookends.right} side="right" /></li>
        </ol>
        {out.map((entry) => {
          const book = row.find((candidate) => candidate.key === entry.key);
          return book && <CasePull key={entry.key} film={{ ...book, id: book.key }} design={design} cover={renderCover(book)} from={() => buttons.current.get(entry.key)}
            width={(unit) => Math.min(236, Math.max(150, unit * 0.58))} place={standInCabinet} closing={entry.closing} onPutBack={putBack} onSettled={() => settled(entry.key)} />;
        })}
        <div className="shelf-plank" aria-hidden="true">{tier === rows.length - 1 && <span className="shelf-nameplate">{bookends.name.trim() || "The Collection"}</span>}</div>
      </div>)}

      <button type="button" role="switch" aria-checked={lit} className="shelf-switch" onClick={() => (onLight ?? setVisitorLight)(!lit)}>
        {lit ? <Lightbulb aria-hidden="true" /> : <LightbulbOff aria-hidden="true" />} Cabinet light <span className="shelf-switch-track" aria-hidden="true" />
      </button>

      {openBook ? (
        <div className="shelf-caption" role="region" aria-live="polite" aria-label={`${openBook.title} details`}>
          <div>
            <strong>{openBook.title}</strong>
            <p>{[openBook.year, openBook.director].filter(Boolean).join(" · ")}</p>
            {(openBook.label || openBook.format) && <p className="shelf-edition">{[openBook.label, openBook.format, openBook.edition].filter(Boolean).join(" · ")}</p>}
          </div>
          <div className="shelf-caption-actions">
            <button type="button" onClick={() => onOpenFilm(openBook.key)}><Film aria-hidden="true" /> Open film</button>
            {onMove && <><button type="button" onClick={() => onMove(openBook.key, -1)} disabled={openIndex <= 0} aria-label="Move left"><ChevronLeft aria-hidden="true" /></button>
            <button type="button" onClick={() => onMove(openBook.key, 1)} disabled={openIndex >= books.length - 1} aria-label="Move right"><ChevronRight aria-hidden="true" /></button></>}
            {onRemove && <button type="button" onClick={() => { putBack(); onRemove(openBook.key); }} aria-label="Remove from shelf"><X aria-hidden="true" /></button>}
          </div>
        </div>
      ) : (
        <p className="shelf-hint">{books.length ? "Tap a spine to pull it out and see the details." : emptyHint}</p>
      )}
    </div>
  );
}

// A brass line of facts about what is on display.
export function ShelfStats({ books }: { books: ShelfBook[] }) {
  const counts = new Map<SpineStyle, number>();
  for (const book of books) {
    const style = spineStyleFor(book.format, book.label);
    counts.set(style, (counts.get(style) ?? 0) + 1);
  }
  const years = books.map((book) => book.year).filter((year): year is number => Boolean(year));
  const decades = new Set(years.map((year) => Math.floor(year / 10)));
  const facts = [
    counts.get("criterion") && `${counts.get("criterion")} Criterion`,
    counts.get("uhd") && `${counts.get("uhd")} 4K UHD`,
    counts.get("bluray") && `${counts.get("bluray")} Blu-ray`,
    counts.get("dvd") && `${counts.get("dvd")} DVD`,
    counts.get("vhs") && `${counts.get("vhs")} VHS`,
    years.length > 1 && `${Math.min(...years)}–${Math.max(...years)}`,
    decades.size > 1 && `${decades.size} decades`,
  ].filter(Boolean) as string[];
  if (!facts.length) return null;
  return <ul className="den-stats" aria-label="On display">{facts.map((fact) => <li key={fact}>{fact}</li>)}</ul>;
}

// A row of small spines for the Home card that leads to the shelf page.
function TeaserSpine({ book, index }: { book: ShelfBook; index: number }) {
  const colour = useCoverColour(book.coverSrc) || "#3a2a1c";
  return <span className={`teaser-spine${isLight(colour) ? " light" : ""}`} style={{ "--spine": colour, "--h": `${78 + ((index * 7) % 3) * 6}%` } as CSSProperties} />;
}

export function ShelfTeaserSpines({ books }: { books: ShelfBook[] }) {
  const empty = Math.max(0, Math.min(SHELF_LIMIT, 7) - books.length);
  return (
    <span className="shelf-teaser-spines" aria-hidden="true">
      {books.map((book, index) => <TeaserSpine key={book.key} book={book} index={index} />)}
      {Array.from({ length: empty }, (_, index) => <span key={index} className="teaser-spine teaser-spine-empty" style={{ "--h": `${78 + (index % 3) * 6}%` } as CSSProperties} />)}
    </span>
  );
}
