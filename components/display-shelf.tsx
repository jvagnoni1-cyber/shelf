"use client";

import { ChevronLeft, ChevronRight, Film, Plus, X } from "lucide-react";
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";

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
};

type SpineStyle = "criterion" | "uhd" | "bluray" | "dvd" | "plain";

export function spineStyleFor(format = "", label = ""): SpineStyle {
  if (/criterion/i.test(label)) return "criterion";
  if (/4k|uhd/i.test(format)) return "uhd";
  if (/blu/i.test(format)) return "bluray";
  if (/dvd/i.test(format)) return "dvd";
  return "plain";
}

const BAND_TEXT: Record<SpineStyle, string> = { criterion: "", uhd: "4K UHD", bluray: "BLU-RAY", dvd: "DVD", plain: "" };
// Case heights differ a little by format, like a real shelf.
const HEIGHT: Record<SpineStyle, number> = { criterion: 236, uhd: 226, bluray: 226, dvd: 248, plain: 232 };

// Average colour of the cover, sampled from a tiny canvas (posters are on this
// site, so the canvas is never tainted). Falls back to a dark neutral.
const colourCache = new Map<string, string>();
function useCoverColour(src: string) {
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

function isLight(rgb: string) {
  const match = rgb.match(/\d+/g);
  if (!match) return false;
  const [r, g, b] = match.map(Number);
  return 0.299 * r + 0.587 * g + 0.114 * b > 150;
}

function Spine({ book, open, onToggle, renderCover }: { book: ShelfBook; open: boolean; onToggle: () => void; renderCover: (book: ShelfBook) => ReactNode }) {
  const colour = useCoverColour(book.coverSrc) || "#2a2a30";
  const style = spineStyleFor(book.format, book.label);
  const ref = useRef<HTMLLIElement>(null);

  useEffect(() => {
    if (open) window.setTimeout(() => ref.current?.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" }), 220);
  }, [open]);

  return (
    <li ref={ref} className={`shelf-book spine-${style}${open ? " open" : ""}`} style={{ "--spine": colour, "--book-h": `${HEIGHT[style]}px` } as CSSProperties}>
      <button type="button" className="shelf-book-button" onClick={onToggle} aria-expanded={open} aria-label={`${book.title}${book.year ? ` (${book.year})` : ""}. ${open ? "Put back" : "Take off the shelf"}`}>
        <span className={`book-spine${isLight(colour) ? " light" : ""}`} aria-hidden="true">
          {style === "criterion" && <span className="spine-criterion-mark">C</span>}
          {BAND_TEXT[style] && <span className="spine-band">{BAND_TEXT[style]}</span>}
          <span className="spine-rule" />
          <span className="spine-title">{book.title}</span>
          <span className="spine-rule" />
          {book.year && <span className="spine-year">{book.year}</span>}
        </span>
        <span className="book-cover" aria-hidden={!open}>{renderCover(book)}</span>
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
  renderCover,
}: {
  books: ShelfBook[];
  onOpenFilm: (key: string) => void;
  onRemove: (key: string) => void;
  onMove: (key: string, direction: -1 | 1) => void;
  onBrowse: () => void;
  renderCover: (book: ShelfBook) => ReactNode;
}) {
  const [openKey, setOpenKey] = useState<string | null>(null);
  const openBook = books.find((book) => book.key === openKey) ?? null;
  const openIndex = openBook ? books.indexOf(openBook) : -1;

  useEffect(() => {
    if (!openKey) return;
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") setOpenKey(null); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [openKey]);

  return (
    <div className="display-shelf">
      <div className="shelf-unit">
        <ol className="shelf-row" aria-label="Your shelf">
          {books.map((book) => (
            <Spine key={book.key} book={book} open={book.key === openKey} onToggle={() => setOpenKey((current) => (current === book.key ? null : book.key))} renderCover={renderCover} />
          ))}
          {books.length < SHELF_LIMIT && (
            <li className="shelf-book shelf-slot">
              <button type="button" className="shelf-add" onClick={onBrowse} aria-label="Add films to your shelf">
                <Plus aria-hidden="true" />
                <span>Add</span>
              </button>
            </li>
          )}
        </ol>
        <div className="shelf-plank" aria-hidden="true" />
      </div>

      {openBook ? (
        <div className="shelf-caption" role="region" aria-live="polite" aria-label={`${openBook.title} details`}>
          <div>
            <strong>{openBook.title}</strong>
            <p>{[openBook.year, openBook.director].filter(Boolean).join(" · ")}</p>
            {(openBook.label || openBook.format) && <p className="shelf-edition">{[openBook.label, openBook.format, openBook.edition].filter(Boolean).join(" · ")}</p>}
          </div>
          <div className="shelf-caption-actions">
            <button type="button" onClick={() => onOpenFilm(openBook.key)}><Film aria-hidden="true" /> Open film</button>
            <button type="button" onClick={() => onMove(openBook.key, -1)} disabled={openIndex <= 0} aria-label="Move left"><ChevronLeft aria-hidden="true" /></button>
            <button type="button" onClick={() => onMove(openBook.key, 1)} disabled={openIndex >= books.length - 1} aria-label="Move right"><ChevronRight aria-hidden="true" /></button>
            <button type="button" onClick={() => { onRemove(openBook.key); setOpenKey(null); }} aria-label="Remove from shelf"><X aria-hidden="true" /></button>
          </div>
        </div>
      ) : (
        <p className="shelf-hint">{books.length ? "Tap a spine to take it off the shelf." : "Your shelf is empty. Add up to ten films with the Shelf button on any film."}</p>
      )}
    </div>
  );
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
