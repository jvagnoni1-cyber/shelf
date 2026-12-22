"use client";

import { Film, PencilLine, X } from "lucide-react";
import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import { CasePull, usePulled, type Placement } from "./case-pull";
import { spineStyleFor, type ShelfBook } from "./display-shelf";
import { caseInfo, DEFAULT_SPINE_DESIGN, MovieSpine, type SpineDesign } from "./movie-spine";

// The whole collection as library shelving: every edition spine out, in the
// chosen order, with divider cards where the group changes (A, B, C… or a
// decade, a director, a format), like the dividers on a library shelf.

export type StackBook = ShelfBook & { id: string; group?: string };

const FORMAT_NAME: Record<ReturnType<typeof spineStyleFor>, string> = { criterion: "Criterion", uhd: "4K UHD", bluray: "Blu-ray", dvd: "DVD", vhs: "VHS", plain: "" };

// In front of its own slot, but always wholly on screen: below the header and
// above the details card.
const standInView: Placement = (home, size, layer) => {
  const highest = 84 - layer.top;
  const lowest = Math.max(highest, window.innerHeight - layer.top - size.h - 224);
  return {
    left: Math.min(Math.max(home.x + home.w / 2 - size.w / 2, 12), Math.max(12, layer.width - size.w - 12)),
    top: Math.min(Math.max(home.y + home.h / 2 - size.h / 2, highest), lowest),
  };
};

function StackSpine({ book, design, selected, away, onSelect, buttonRef }: { book: StackBook; design: SpineDesign; selected: boolean; away: boolean; onSelect: () => void; buttonRef: (node: HTMLButtonElement | null) => void }) {
  const style = spineStyleFor(book.format, book.label);
  const info = caseInfo(book);
  return (
    <li className={`stacks-spine ms-on spine-${style}${away ? " selected" : ""}`} style={{ "--wk": info.thickness } as CSSProperties}>
      <button ref={buttonRef} type="button" onClick={onSelect} aria-pressed={selected}>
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
  const { out, openKey: selectedId, toggle, putBack, settled } = usePulled();
  const buttons = useRef(new Map<string, HTMLButtonElement>());
  const selected = books.find((book) => book.id === selectedId) ?? null;

  useEffect(() => {
    if (!selectedId) return;
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") putBack(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [selectedId]); // eslint-disable-line react-hooks/exhaustive-deps

  const shelfItems: ReactNode[] = [];
  let lastGroup: string | undefined;
  for (const book of books) {
    if (book.group && book.group !== lastGroup) {
      shelfItems.push(<li key={`group-${book.group}`} className={`stacks-divider${book.group.length <= 2 ? " short" : ""}`}><span>{book.group}</span></li>);
      lastGroup = book.group;
    }
    shelfItems.push(<StackSpine key={book.id} book={book} design={design} selected={book.id === selectedId} away={out.some((entry) => entry.key === book.id)} onSelect={() => toggle(book.id)} buttonRef={(node) => { if (node) buttons.current.set(book.id, node); else buttons.current.delete(book.id); }} />);
  }

  return (
    <div className="stacks">
      <div className="stacks-case-frame">
        <span className="stacks-cornice" aria-hidden="true" />
        <ol className="stacks-run" aria-label="Collection shelves">{shelfItems}</ol>
      </div>
      {out.map((entry) => {
        const book = books.find((candidate) => candidate.id === entry.key);
        return book && <CasePull key={entry.key} film={book} design={design} cover={renderCover(book)} from={() => buttons.current.get(entry.key)}
          width={(layer) => Math.min(230, Math.max(150, layer * 0.56))} place={standInView} closing={entry.closing} onPutBack={putBack} onSettled={() => settled(entry.key)} />;
      })}
      <div className="stacks-detail" role="region" aria-live="polite" aria-label="Selected edition">
        {selected ? (
          <div className="stacks-detail-card">
            <div className="stacks-detail-text">
              <strong>{selected.title}</strong>
              <p>{[selected.year, selected.director].filter(Boolean).join(" · ")}</p>
              {(selected.label || selected.format || selected.edition) && <p className="stacks-detail-edition">{[selected.label, selected.format, selected.edition].filter(Boolean).join(" · ")}</p>}
              <div className="stacks-detail-actions">
                <button type="button" onClick={() => onOpenFilm(selected.key)}><Film aria-hidden="true" /> Open film</button>
                {onEdit && <button type="button" onClick={() => onEdit(selected.id)}><PencilLine aria-hidden="true" /> Edit edition</button>}
              </div>
            </div>
            <button type="button" className="stacks-detail-close" onClick={putBack} aria-label="Put it back"><X aria-hidden="true" /></button>
          </div>
        ) : (
          <p className="stacks-hint">Tap a spine to pull it out. Change the order with Sort.</p>
        )}
      </div>
    </div>
  );
}
