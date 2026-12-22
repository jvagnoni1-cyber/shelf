"use client";

import { ChevronLeft, ChevronRight, Film, Lightbulb, LightbulbOff, Plus, X } from "lucide-react";
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { BookendArt, DEFAULT_BOOKENDS, type BookendSettings } from "./bookends";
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

function Spine({ book, design, open, onToggle, buttonRef }: { book: ShelfBook; design: SpineDesign; open: boolean; onToggle: () => void; buttonRef: (node: HTMLButtonElement | null) => void }) {
  const style = spineStyleFor(book.format, book.label);
  return (
    <li className={`shelf-book spine-${style}${open ? " open" : ""}`} style={{ "--book-h": `${SLOT_HEIGHT}px` } as CSSProperties}>
      <button ref={buttonRef} type="button" className="shelf-book-button" onClick={onToggle} aria-expanded={open}>
        <span className="sr-only">{book.title}{book.year ? ` (${book.year})` : ""}. {open ? "Put back" : "Take off the shelf"}</span>
        <MovieSpine className="book-spine" design={design} film={{ ...book, id: book.key }} />
      </button>
    </li>
  );
}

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
}: {
  books: ShelfBook[];
  design?: SpineDesign;
  bookends?: BookendSettings;
  onOpenFilm: (key: string) => void;
  // Someone else's shelf: their name, and none of the three below.
  ownerName?: string;
  onRemove?: (key: string) => void;
  onMove?: (key: string, direction: -1 | 1) => void;
  onBrowse?: () => void;
  // Saves the light switch. Without it (someone else's shelf) the switch works
  // for this visit only.
  onLight?: (on: boolean) => void;
  renderCover: (book: ShelfBook) => ReactNode;
}) {
  const [openKey, setOpenKey] = useState<string | null>(null);
  const openBook = books.find((book) => book.key === openKey) ?? null;
  const openIndex = openBook ? books.indexOf(openBook) : -1;
  const unitRef = useRef<HTMLDivElement>(null);
  const buttons = useRef(new Map<string, HTMLButtonElement>());
  const pulloutRef = useRef<HTMLButtonElement>(null);
  // Where the pulled-out cover sits: centred on its spine, kept inside the unit.
  const [pulloutLeft, setPulloutLeft] = useState(0);

  useEffect(() => {
    if (!openKey) return;
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") setOpenKey(null); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [openKey]);

  useLayoutEffect(() => {
    if (!openKey) return;
    const place = () => {
      const unit = unitRef.current;
      const button = buttons.current.get(openKey);
      if (!unit || !button) return;
      const width = pulloutRef.current?.offsetWidth ?? 150;
      const unitBox = unit.getBoundingClientRect();
      const box = button.getBoundingClientRect();
      const centre = box.left - unitBox.left + box.width / 2;
      // The unit's frame is a border, so offset from its padding edge.
      const inner = unit.clientWidth;
      const frame = (unitBox.width - inner) / 2;
      setPulloutLeft(Math.min(Math.max(centre - frame - width / 2, 8), inner - width - 8));
    };
    place();
    window.addEventListener("resize", place);
    return () => window.removeEventListener("resize", place);
  }, [openKey, books]);

  const [visitorLight, setVisitorLight] = useState<boolean | null>(null);
  const lit = onLight ? bookends.light : visitorLight ?? bookends.light;
  const canAdd = Boolean(onBrowse) && books.length < SHELF_LIMIT;
  const slots = books.length + (canAdd ? 1 : 0);

  return (
    <div className="display-shelf">
      <div className={`shelf-unit${openBook ? " has-open" : ""}`} ref={unitRef} data-light={lit ? "on" : "off"} style={{ "--n": Math.max(slots, 1) } as CSSProperties}>
        <span className="shelf-cab off" aria-hidden="true" />
        <span className="shelf-cab on" aria-hidden="true" />
        <ol className="shelf-row" aria-label={ownerName ? `${ownerName}'s shelf` : "Your shelf"}>
          <li className="shelf-bookend left" aria-hidden="true"><BookendArt design={bookends.left} side="left" /></li>
          {books.map((book) => (
            <Spine
              key={book.key}
              book={book}
              design={design}
              open={book.key === openKey}
              onToggle={() => setOpenKey((current) => (current === book.key ? null : book.key))}
              buttonRef={(node) => { if (node) buttons.current.set(book.key, node); else buttons.current.delete(book.key); }}
            />
          ))}
          {canAdd && (
            <li className="shelf-book shelf-slot">
              <button type="button" className="shelf-add" onClick={onBrowse} aria-label="Add films to your shelf">
                <Plus aria-hidden="true" />
                <span>Add</span>
              </button>
            </li>
          )}
          <li className="shelf-bookend right" aria-hidden="true"><BookendArt design={bookends.right} side="right" /></li>
        </ol>
        {openBook && (
          <button key={openBook.key} ref={pulloutRef} type="button" className="shelf-pullout" style={{ left: pulloutLeft }} onClick={() => setOpenKey(null)} aria-label={`Put ${openBook.title} back`}>
            {renderCover(openBook)}
          </button>
        )}
        <div className="shelf-plank" aria-hidden="true"><span className="shelf-nameplate">{bookends.name.trim() || "The Collection"}</span></div>
      </div>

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
            {onRemove && <button type="button" onClick={() => { onRemove(openBook.key); setOpenKey(null); }} aria-label="Remove from shelf"><X aria-hidden="true" /></button>}
          </div>
        </div>
      ) : (
        <p className="shelf-hint">{books.length ? "Tap a spine to pull it out and see the details." : "Your shelf is empty. Add up to ten films with the Shelf button on any film."}</p>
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
