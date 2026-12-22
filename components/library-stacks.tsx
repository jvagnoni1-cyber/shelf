"use client";

import { Film, PencilLine, X } from "lucide-react";
import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { spineStyleFor, type ShelfBook } from "./display-shelf";
import { caseInfo, DEFAULT_SPINE_DESIGN, MovieSpine, type SpineDesign } from "./movie-spine";

// The whole collection as library shelving: every edition spine out, in the
// chosen order, with divider cards where the group changes (A, B, C… or a
// decade, a director, a format), like the dividers on a library shelf.

export type StackBook = ShelfBook & { id: string; group?: string };

const FORMAT_NAME: Record<ReturnType<typeof spineStyleFor>, string> = { criterion: "Criterion", uhd: "4K UHD", bluray: "Blu-ray", dvd: "DVD", vhs: "VHS", plain: "" };

function StackSpine({ book, design, selected, onSelect }: { book: StackBook; design: SpineDesign; selected: boolean; onSelect: () => void }) {
  const style = spineStyleFor(book.format, book.label);
  const info = caseInfo(book);
  return (
    <li className={`stacks-spine ms-on spine-${style}${selected ? " selected" : ""}`} style={{ "--wk": info.thickness } as CSSProperties}>
      <button type="button" onClick={onSelect} aria-pressed={selected}>
        <span className="sr-only">{book.title}{book.year ? ` (${book.year})` : ""}{FORMAT_NAME[style] ? `, ${FORMAT_NAME[style]}` : ""}{info.shell === "steel" ? ", Steelbook" : ""}{info.boxSet ? ", box set" : ""}</span>
        <MovieSpine design={design} film={book} />
      </button>
    </li>
  );
}

export function LibraryStacks({ books, onOpenFilm, onEdit, renderCover, design = DEFAULT_SPINE_DESIGN }: {
  books: StackBook[];
  design?: SpineDesign;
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
    shelfItems.push(<StackSpine key={book.id} book={book} design={design} selected={book.id === selectedId} onSelect={() => setSelectedId((current) => (current === book.id ? null : book.id))} />);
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
