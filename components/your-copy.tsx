"use client";

import { Camera, HandHelping, MapPin, Plus, X } from "lucide-react";
import { useState, type FormEvent, type ReactNode } from "react";
import { BOX_MAX, cleanCopy, COPY_LIMITS, hasStory, isOverdue, loanText, PHOTOS_MAX, today, type BoxFilm, type CopyDetails } from "../lib/copy-details";
import { filmKey } from "../lib/film-keys";
import { searchFilms } from "../lib/film-search";
import { looksBoxed } from "../lib/owned-films";
import { usePhotos } from "../lib/copy-photos";
import { imageFileToDataUrl } from "../lib/read-image";
import type { DiscItem } from "../lib/shelf-types";
import { Button } from "./ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "./ui/dialog";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "./ui/sheet";
import { Textarea } from "./ui/textarea";

/** A copy's story, place, loan and photos, on its film's page. */
export function CopyPanel({ item, title, onEdit, onReturn }: { item: DiscItem; title: string; onEdit: () => void; onReturn: () => void }) {
  const copy = item.copy;
  const photos = usePhotos(copy?.photos);
  const [open, setOpen] = useState<number | null>(null);
  const shown = open === null ? undefined : photos[open];
  if (!copy || !hasStory(copy)) return <button type="button" className="copy-start" onClick={onEdit}><Camera aria-hidden="true" /><span><strong>Tell its story</strong><small>Where you found it, photos, where it&rsquo;s kept, and who has borrowed it.</small></span></button>;
  return (
    <section className="copy-panel" aria-label={`Your copy of ${title}`}>
      {copy.lent && <p className={isOverdue(copy.lent) ? "copy-loan overdue" : "copy-loan"}><HandHelping aria-hidden="true" /><span><strong>Lent to {copy.lent.to}</strong>{loanText(copy.lent) && <small>{loanText(copy.lent)}</small>}</span><button type="button" onClick={onReturn}>It&rsquo;s back</button></p>}
      {photos.length > 0 && <ul className="copy-photos">{photos.map((photo, index) => <li key={photo.ref}><button type="button" onClick={() => setOpen(index)} aria-label={`Photo ${index + 1} of ${photos.length}`}><img src={photo.src} alt="" /></button></li>)}</ul>}
      {copy.why && <p className="copy-why">{copy.why}</p>}
      {copy.films && <p className="copy-box"><strong>In the box</strong> {copy.films.map((film) => film.title).join(", ")}</p>}
      {(copy.found || copy.from || copy.place) && <dl className="copy-facts">
        {copy.found && <div><dt>Found</dt><dd>{copy.found}</dd></div>}
        {copy.from && <div><dt>From</dt><dd>{copy.from}</dd></div>}
        {copy.place && <div><dt>Kept</dt><dd><MapPin aria-hidden="true" /> {copy.place}</dd></div>}
      </dl>}
      <button type="button" className="copy-edit" onClick={onEdit}>Edit story, photos &amp; loan</button>
      <Dialog open={Boolean(shown)} onOpenChange={(next) => { if (!next) setOpen(null); }}>
        <DialogContent className="copy-viewer">
          <DialogTitle className="sr-only">Your copy of {title}</DialogTitle>
          <DialogDescription className="sr-only">Photo {(open ?? 0) + 1} of {photos.length}</DialogDescription>
          {shown && <img src={shown.src} alt={`Your copy of ${title}, photo ${(open ?? 0) + 1}`} />}
          {photos.length > 1 && <div className="copy-viewer-steps"><Button type="button" variant="outline" size="sm" onClick={() => setOpen(((open ?? 0) + photos.length - 1) % photos.length)}>Previous</Button><span aria-hidden="true">{(open ?? 0) + 1} / {photos.length}</span><Button type="button" variant="outline" size="sm" onClick={() => setOpen(((open ?? 0) + 1) % photos.length)}>Next</Button></div>}
        </DialogContent>
      </Dialog>
    </section>
  );
}

type Library = { title: string; year: number }[];
export function CopySheet({ item, films, places, onSave, onClose }: { item: DiscItem | undefined; films: Library; places: string[]; onSave: (id: string, copy: CopyDetails | undefined) => Promise<void>; onClose: () => void }) {
  return (
    <Sheet open={Boolean(item)} onOpenChange={(open) => { if (!open) onClose(); }}>
      <SheetContent className="editor-sheet" side="right">
        <SheetHeader className="editor-header"><SheetTitle>Your copy</SheetTitle><SheetDescription>{item ? [item.title, item.edition || item.format].filter(Boolean).join(" · ") : ""}. Only you see this.</SheetDescription></SheetHeader>
        {item && <CopyForm key={item.id} item={item} films={films} places={places} onSave={onSave} onClose={onClose} />}
      </SheetContent>
    </Sheet>
  );
}

function CopyForm({ item, films, places, onSave, onClose }: { item: DiscItem; films: Library; places: string[]; onSave: (id: string, copy: CopyDetails | undefined) => Promise<void>; onClose: () => void }) {
  const [draft, setDraft] = useState(() => ({ found: item.copy?.found ?? "", from: item.copy?.from ?? "", why: item.copy?.why ?? "", place: item.copy?.place ?? "", to: item.copy?.lent?.to ?? "", on: item.copy?.lent?.on || today(), due: item.copy?.lent?.due ?? "" }));
  const [photos, setPhotos] = useState<string[]>(item.copy?.photos ?? []);
  const [box, setBox] = useState<BoxFilm[]>(item.copy?.films ?? []);
  const [boxed, setBoxed] = useState(() => looksBoxed(item));
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const pictures = new Map(usePhotos(photos).map((photo) => [photo.ref, photo.src]));
  const room = PHOTOS_MAX - photos.length;
  const field = (name: keyof typeof draft) => ({ id: `copy-${name}`, value: draft[name], onChange: (event: { target: { value: string } }) => { const { value } = event.target; setDraft((current) => ({ ...current, [name]: value })); } });

  async function addPhotos(files: File[]) {
    setBusy("Adding…"); setError("");
    try {
      for (const file of files.slice(0, room)) {
        const picture = await imageFileToDataUrl(file, { side: 1200 });
        setPhotos((current) => current.includes(picture) ? current : [...current, picture].slice(0, PHOTOS_MAX));
      }
      if (files.length > room) setError(`Up to ${PHOTOS_MAX} photos for each copy.`);
    } catch (problem) { setError(problem instanceof Error ? problem.message : "That picture could not be read."); } finally { setBusy(""); }
  }
  async function save(event: FormEvent) {
    event.preventDefault();
    setBusy("Saving…");
    await onSave(item.id, cleanCopy({ ...draft, lent: draft.to.trim() ? { to: draft.to, on: draft.on, due: draft.due } : undefined, photos, films: box, watched: item.copy?.watched }));
    onClose();
  }
  return (
    <form className="edition-form copy-form" onSubmit={save}>
      {boxed ? <BoxFilms box={box} films={films} onChange={setBox} /> : <button type="button" className="copy-boxed" onClick={() => setBoxed(true)}>Is it a box set? List the films inside</button>}
      <div className="form-section"><span className="form-section-label">Its story</span>
        <div className="form-field"><Label htmlFor="copy-found">Where you found it</Label><Input {...field("found")} maxLength={COPY_LIMITS.found} placeholder="A market in Fitzroy, 2019" autoComplete="off" /></div>
        <div className="form-field"><Label htmlFor="copy-from">Who it&rsquo;s from</Label><Input {...field("from")} maxLength={COPY_LIMITS.from} placeholder="Dad, a swap with Sam…" autoComplete="off" /></div>
        <div className="form-field"><Label htmlFor="copy-why">Why you keep it</Label><Textarea {...field("why")} maxLength={COPY_LIMITS.why} rows={4} placeholder="The first film we watched in the new house…" /></div>
      </div>
      <div className="form-section"><span className="form-section-label">Photos</span>
        {photos.length > 0 && <ul className="copy-photos">{photos.map((photo, index) => <li key={photo}>{pictures.has(photo) ? <img src={pictures.get(photo)} alt={`Photo ${index + 1}`} /> : <span className="copy-photo-wait" />}<button type="button" className="copy-photo-remove" aria-label={`Remove photo ${index + 1}`} onClick={() => setPhotos((current) => current.filter((entry) => entry !== photo))}><X aria-hidden="true" /></button></li>)}</ul>}
        <input id="copy-photo-input" type="file" accept="image/*" multiple className="sr-only" tabIndex={-1} aria-label="Choose photos" onChange={(event) => { const files = [...(event.target.files ?? [])]; event.target.value = ""; if (files.length) void addPhotos(files); }} />
        {room > 0 && <Button type="button" variant="outline" size="sm" disabled={Boolean(busy)} onClick={() => document.getElementById("copy-photo-input")?.click()}><Camera aria-hidden="true" /> {busy === "Adding…" ? busy : "Add photos"}</Button>}
        {error && <small role="alert" className="upload-error">{error}</small>}
        <small>Up to {PHOTOS_MAX}: the case, a signature, damage, the booklet. Photos stay on this device and don&rsquo;t sync, so download a backup to keep them safe.</small>
      </div>
      <div className="form-section"><span className="form-section-label">Where it&rsquo;s kept</span>
        <datalist id="copy-places">{places.map((place) => <option key={place} value={place} />)}</datalist>
        <div className="form-field"><Label htmlFor="copy-place">Spot</Label><Input {...field("place")} list="copy-places" maxLength={COPY_LIMITS.place} placeholder="Lounge, shelf 2" autoComplete="off" /></div>
      </div>
      <div className="form-section"><span className="form-section-label">Loan</span>
        <div className="form-field"><Label htmlFor="copy-to">Lent to</Label><Input {...field("to")} maxLength={COPY_LIMITS.to} placeholder="Leave empty if it’s home" autoComplete="off" /></div>
        {draft.to.trim() && <div className="field-grid"><div className="form-field"><Label htmlFor="copy-on">Since</Label><Input type="date" {...field("on")} /></div><div className="form-field"><Label htmlFor="copy-due">Due back <span>optional</span></Label><Input type="date" {...field("due")} /></div></div>}
      </div>
      <div className="editor-actions"><div className="editor-actions-right"><Button type="submit" className="order-last" disabled={Boolean(busy)}>{busy === "Saving…" ? busy : "Save"}</Button><Button type="button" variant="outline" onClick={onClose}>Cancel</Button></div></div>
    </form>
  );
}

// The films in a box set, found in the library or typed in.
function BoxFilms({ box, films, onChange }: { box: BoxFilm[]; films: Library; onChange: (box: BoxFilm[]) => void }) {
  const [term, setTerm] = useState("");
  const inside = new Set(box.map((film) => filmKey(film.title, film.year)));
  const typed = term.trim();
  const matches = searchFilms(films, typed, 8).filter((film) => !inside.has(filmKey(film.title, film.year))).slice(0, 5);
  const add = (film: BoxFilm) => { onChange([...box, film]); setTerm(""); document.getElementById("copy-box")?.focus(); };
  return (
    <div className="form-section"><span className="form-section-label">Films in the box</span>
      {box.length > 0 && <ol className="copy-box-list">{box.map((film) => <li key={filmKey(film.title, film.year)}><span>{film.title}{film.year ? ` (${film.year})` : ""}</span><button type="button" aria-label={`Take out ${film.title}`} onClick={() => onChange(box.filter((entry) => entry !== film))}><X aria-hidden="true" /></button></li>)}</ol>}
      {box.length < BOX_MAX && <div className="form-field"><Label htmlFor="copy-box">Add a film</Label><Input id="copy-box" value={term} maxLength={120} placeholder="Title" autoComplete="off" onChange={(event) => setTerm(event.target.value)} onKeyDown={(event) => { if (event.key !== "Enter") return; event.preventDefault(); if (matches[0]) add({ title: matches[0].title, year: matches[0].year }); }} />
        {typed.length > 1 && <ul className="copy-box-matches">{matches.map((film) => <li key={filmKey(film.title, film.year)}><button type="button" onClick={() => add({ title: film.title, year: film.year })}><Plus aria-hidden="true" /> {film.title} ({film.year})</button></li>)}{!inside.has(filmKey(typed)) && <li><button type="button" onClick={() => add({ title: typed })}><Plus aria-hidden="true" /> Add &ldquo;{typed}&rdquo; as typed</button></li>}</ul>}</div>}
      <small>Shelf then counts these films as yours when it picks one for tonight or looks for doubles.</small>
    </div>
  );
}

/** Profile: what is out, and who has it. Nothing when it is all home. */
export function LoansPanel({ loans, renderCover, onOpen, onReturn }: { loans: DiscItem[]; renderCover: (item: DiscItem) => ReactNode; onOpen: (item: DiscItem) => void; onReturn: (id: string) => void }) {
  if (!loans.length) return null;
  return (
    <section className="home-section" aria-labelledby="loans-title">
      <div className="home-section-heading"><div><p className="eyebrow">Only you see this</p><h2 id="loans-title">Out on loan</h2></div></div>
      <ul className="loan-list">{loans.map((item) => { const loan = item.copy?.lent; return loan && <li key={item.id}>
        <button type="button" className="loan-film" onClick={() => onOpen(item)}>{renderCover(item)}<span><strong>{item.title}</strong><span>{loan.to}</span>{loanText(loan) && <small className={isOverdue(loan) ? "overdue" : undefined}>{loanText(loan)}</small>}</span></button>
        <button type="button" className="show-all" aria-label={`It’s back: ${item.title}`} onClick={() => onReturn(item.id)}>It&rsquo;s back</button>
      </li>; })}</ul>
    </section>
  );
}
