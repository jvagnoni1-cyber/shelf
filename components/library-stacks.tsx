"use client";

import { Film, PencilLine, X } from "lucide-react";
import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { isLight, spineStyleFor, useCoverColour, type ShelfBook } from "./display-shelf";

// The whole collection as library shelving: every edition spine out, in the
// chosen order, with divider cards where the group changes (A, B, C… or a
// decade, a director, a format), like the dividers on a library shelf.

export type StackBook = ShelfBook & { id: string; group?: string };

const FORMAT_NAME: Record<ReturnType<typeof spineStyleFor>, string> = { criterion: "Criterion", uhd: "4K UHD", bluray: "Blu-ray", dvd: "DVD", plain: "" };
const BAND: Record<ReturnType<typeof spineStyleFor>, string> = { criterion: "", uhd: "4K", bluray: "BD", dvd: "DVD", plain: "" };

function StackSpine({ book, selected, onSelect }: { book: StackBook; selected: boolean; onSelect: () => void }) {
  const colour = useCoverColour(book.coverSrc) || "#2b2622";
  const style = spineStyleFor(book.format, book.label);
  return (
    <li className={`stacks-spine spine-${style}${selected ? " selected" : ""}`} style={{ "--spine": colour } as CSSProperties}>
      <button type="button" onClick={onSelect} aria-pressed={selected}>
        <span className="sr-only">{book.title}{book.year ? ` (${book.year})` : ""}{FORMAT_NAME[style] ? `, ${FORMAT_NAME[style]}` : ""}</span>
        <span className={`stacks-case${style === "criterion" || isLight(colour) ? " light" : ""}`} aria-hidden="true">
          {style === "criterion" ? <span className="stacks-c">C</span> : BAND[style] && <span className="stacks-band">{BAND[style]}</span>}
          <span className="stacks-title">{book.title}</span>
          {book.year && <span className="stacks-year">{String(book.year).slice(2)}</span>}
        </span>
      </button>
    </li>
  );
}

export function LibraryStacks({ books, onOpenFilm, onEdit, renderCover }: {
  books: StackBook[];
  onOpenFilm: (key: string) => void;
  onEdit?: (id: string) => void;
  renderCover: (book: StackBook) => ReactNode;
}) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selected = books.find((book) => book.id === selectedId) ?? null;

  useEffect(() => {
    if (!selectedId) return;
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") setSelectedId(null); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [selectedId]);

  const shelfItems: ReactNode[] = [];
  let lastGroup: string | undefined;
  for (const book of books) {
    if (book.group && book.group !== lastGroup) {
      shelfItems.push(<li key={`group-${book.group}`} className={`stacks-divider${book.group.length <= 2 ? " short" : ""}`}><span>{book.group}</span></li>);
      lastGroup = book.group;
    }
    shelfItems.push(<StackSpine key={book.id} book={book} selected={book.id === selectedId} onSelect={() => setSelectedId((current) => (current === book.id ? null : book.id))} />);
  }

  return (
    <div className="stacks">
      <div className="stacks-case-frame">
        <span className="stacks-cornice" aria-hidden="true" />
        <ol className="stacks-run" aria-label="Collection shelves">{shelfItems}</ol>
      </div>
      <div className="stacks-detail" role="region" aria-live="polite" aria-label="Selected edition">
        {selected ? (
          <div className="stacks-detail-card">
            <div className="stacks-detail-cover">{renderCover(selected)}</div>
            <div className="stacks-detail-text">
              <strong>{selected.title}</strong>
              <p>{[selected.year, selected.director].filter(Boolean).join(" · ")}</p>
              {(selected.label || selected.format || selected.edition) && <p className="stacks-detail-edition">{[selected.label, selected.format, selected.edition].filter(Boolean).join(" · ")}</p>}
              <div className="stacks-detail-actions">
                <button type="button" onClick={() => onOpenFilm(selected.key)}><Film aria-hidden="true" /> Open film</button>
                {onEdit && <button type="button" onClick={() => onEdit(selected.id)}><PencilLine aria-hidden="true" /> Edit edition</button>}
              </div>
            </div>
            <button type="button" className="stacks-detail-close" onClick={() => setSelectedId(null)} aria-label="Put it back"><X aria-hidden="true" /></button>
          </div>
        ) : (
          <p className="stacks-hint">Tap a spine to pull it out. Change the order with Sort.</p>
        )}
      </div>
    </div>
  );
}
