"use client";
// Settings > Import: a spreadsheet (CSV) of films becomes editions in one go.
// Choose a file, check what Shelf understood, import; Undo takes it back.
import { useMemo, useRef, useState, type ReactNode } from "react";
import { Check, CircleAlert, FileSpreadsheet, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { detectColumns, FIELD_NAMES, IMPORT_ROW_LIMIT, parseCsv, planImport, rowsFromCsv, TEMPLATE_CSV, type Existing, type ImportField, type ImportRow, type PlannedRow } from "@/lib/csv-import";
import type { LibraryFilm } from "@/lib/barcode-match";

export type { PlannedRow };

function downloadTemplate() {
  const url = URL.createObjectURL(new Blob(["\uFEFF", TEMPLATE_CSV], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = "shelf-import-template.csv";
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

type Loaded = { name: string; rows: ImportRow[]; fields: ImportField[]; truncated: boolean };

export function CsvImport<T extends LibraryFilm>({ films, existing, disabled, onImport, onUndo, renderCover, room = Infinity, onNeedAccount }: {
  films: readonly T[];
  existing: Existing[];
  disabled?: boolean;
  /** Adds the rows; returns the new editions' ids for Undo. */
  onImport: (rows: PlannedRow<T>[]) => string[];
  onUndo: (ids: string[]) => void;
  renderCover: (film: T) => ReactNode;
  /** How many can be added without an account; the rest need one. */
  room?: number;
  onNeedAccount?: () => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [problem, setProblem] = useState("");
  const [fallback, setFallback] = useState<"owned" | "wanted">("owned");
  const [done, setDone] = useState<{ ids: string[]; count: number; name: string } | null>(null);
  const [undone, setUndone] = useState(false);
  const [showAll, setShowAll] = useState(false);

  async function read(file: File) {
    setProblem("");
    if (file.size > 10 * 1024 * 1024) { setProblem("That file is over 10 MB. Split it into smaller files and import each."); return; }
    if (/\.(xlsx?|numbers|ods)$/i.test(file.name)) { setProblem("That’s a spreadsheet file, not a CSV. In Excel, Numbers or Google Sheets choose File → Save As (or Download / Export) → CSV, then import that file."); return; }
    const text = await file.text();
    const cells = parseCsv(text);
    if (!cells.length) { setProblem("That file is empty."); return; }
    const { map, hasHeadings } = detectColumns(cells);
    const rows = rowsFromCsv(cells, map, hasHeadings);
    if (!rows.length) { setProblem("No film titles found. The file needs a column headed Title (or Film, Movie or Name)."); return; }
    const fields = (Object.keys(map) as ImportField[]).sort((a, b) => map[a]! - map[b]!);
    setShowAll(false);
    setLoaded({ name: file.name, rows, fields: hasHeadings ? fields : ["title", ...(map.year !== undefined ? ["year" as const] : [])], truncated: cells.length - (hasHeadings ? 1 : 0) > IMPORT_ROW_LIMIT });
  }

  const plan = useMemo(() => loaded ? planImport(loaded.rows, films, existing, fallback) : [], [loaded, films, existing, fallback]);
  const adding = plan.filter((entry) => !entry.skip);
  const fits = adding.slice(0, room);
  const matched = adding.filter((entry) => entry.film);
  const unmatched = adding.filter((entry) => !entry.film);
  const guessed = matched.filter((entry) => entry.guessed);
  const already = plan.filter((entry) => entry.skip === "already").length;
  const repeats = plan.filter((entry) => entry.skip === "repeat").length;
  const fileHasStatus = loaded?.fields.includes("status");
  const toWant = adding.filter((entry) => entry.status === "wanted").length;

  function runImport() {
    if (!loaded || !fits.length) return;
    const ids = onImport(fits);
    setDone({ ids, count: ids.length, name: loaded.name });
    setUndone(false);
    setLoaded(null);
  }

  const preview = showAll ? adding : adding.slice(0, 40);

  return (
    <>
      <div className="backup-actions">
        <Button variant="outline" onClick={() => input.current?.click()} disabled={disabled}><Upload /> Import from CSV</Button>
        <Button variant="ghost" onClick={downloadTemplate}><FileSpreadsheet /> Download a template</Button>
      </div>
      <input ref={input} type="file" accept=".csv,.tsv,.txt,text/csv,text/plain,.xlsx,.xls,.numbers" hidden onChange={(event) => { const file = event.target.files?.[0]; if (file) void read(file); event.target.value = ""; }} />
      <p className="results-note">Any spreadsheet with a Title column works: your own list, or an export from CLZ, Blu-ray.com, Letterboxd or Shelf. Year, Format, Packaging, Label, Price paid, Date bought, Barcode and Notes are picked up when present.</p>
      {problem && <p className="import-problem" role="alert"><CircleAlert aria-hidden="true" /> {problem}</p>}
      {done && <p className="import-done" role="status">
        {undone ? <>Import undone. Nothing from {done.name} is left.</> : <><Check aria-hidden="true" /> Imported {done.count} edition{done.count === 1 ? "" : "s"} from {done.name}. <button type="button" className="import-undo" onClick={() => { onUndo(done.ids); setUndone(true); }}>Undo</button></>}
      </p>}

      <Dialog open={Boolean(loaded)} onOpenChange={(open) => { if (!open) setLoaded(null); }}>
        <DialogContent className="import-dialog">
          {loaded && <>
            <DialogHeader className="import-head">
              <DialogTitle>Import {loaded.rows.length} film{loaded.rows.length === 1 ? "" : "s"}</DialogTitle>
              <DialogDescription>From {loaded.name}. Check what Shelf found, then import. You can undo it afterwards.</DialogDescription>
            </DialogHeader>
            {loaded.truncated && <p className="import-problem"><CircleAlert aria-hidden="true" /> Only the first {IMPORT_ROW_LIMIT.toLocaleString()} rows are read. Import the rest as a second file.</p>}
            <div className="import-columns"><span>Columns found:</span><ul>{loaded.fields.map((field) => <li key={field}>{FIELD_NAMES[field]}</li>)}</ul></div>
            <fieldset className="import-where">
              <legend>{fileHasStatus ? "Rows that don’t say, add to" : "Add them to"}</legend>
              <label className={fallback === "owned" ? "selected" : ""}><input type="radio" name="import-where" checked={fallback === "owned"} onChange={() => setFallback("owned")} /> My collection</label>
              <label className={fallback === "wanted" ? "selected" : ""}><input type="radio" name="import-where" checked={fallback === "wanted"} onChange={() => setFallback("wanted")} /> My wantlist</label>
            </fieldset>
            <ul className="import-summary">
              <li><strong>{matched.length}</strong> matched to the film library{guessed.length ? <> ({guessed.length} without a year, so the likeliest film was picked)</> : null}</li>
              {unmatched.length > 0 && <li><strong>{unmatched.length}</strong> not in the library: added just as written</li>}
              {already > 0 && <li><strong>{already}</strong> already on your shelf in that format: skipped</li>}
              {repeats > 0 && <li><strong>{repeats}</strong> repeated in the file: added once</li>}
              {fileHasStatus && toWant > 0 && <li><strong>{toWant}</strong> going to your wantlist</li>}
            </ul>
            <ol className="import-list" aria-label="What will be imported">
              {preview.map((entry) => <li key={entry.row.line} className={entry.film ? "" : "is-new"}>
                <span className="import-cover" aria-hidden="true">{entry.film ? renderCover(entry.film) : null}</span>
                <span className="import-what">
                  <strong>{entry.film?.title ?? entry.row.title}</strong>
                  <small>{[entry.film?.year ?? entry.row.year, entry.row.format, entry.row.packaging !== "Standard" ? entry.row.packaging : "", entry.status === "wanted" && fileHasStatus ? "Wantlist" : ""].filter(Boolean).join(" · ")}</small>
                  {!entry.film && <small className="import-flag">Not in the library</small>}
                  {entry.guessed && <small className="import-flag">No year: check it’s the right film</small>}
                </span>
              </li>)}
            </ol>
            {adding.length > preview.length && <button type="button" className="import-more" onClick={() => setShowAll(true)}>Show all {adding.length}</button>}
            {fits.length < adding.length && <p className="import-problem"><CircleAlert aria-hidden="true" /> <span>{fits.length ? `Without an account there’s room for ${fits.length} of these ${adding.length}.` : "There’s no room for more films without an account."} It&rsquo;s free, then import the whole file. <button type="button" className="import-undo" onClick={() => { setLoaded(null); onNeedAccount?.(); }}>Create an account</button></span></p>}
            <DialogFooter className="import-actions">
              <Button variant="outline" onClick={() => setLoaded(null)}>Cancel</Button>
              <Button onClick={runImport} disabled={!fits.length}>{adding.length ? `Import ${fits.length < adding.length && fits.length ? "the first " : ""}${fits.length || adding.length} edition${(fits.length || adding.length) === 1 ? "" : "s"}` : "Nothing new to import"}</Button>
            </DialogFooter>
          </>}
        </DialogContent>
      </Dialog>
    </>
  );
}
