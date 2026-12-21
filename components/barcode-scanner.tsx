"use client";
// Scan the barcode on the back of a case with the phone camera, or type its
// number, and Shelf finds the edition. Android Chrome reads barcodes itself
// (BarcodeDetector); elsewhere a bundled decoder (public/zxing) does it.
import { FormEvent, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Flashlight, Keyboard, LoaderCircle, RotateCcw, ScanBarcode, Search, X } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { matchLibraryFilm, normaliseBarcode, type LibraryFilm, type ScannedEdition } from "@/lib/barcode-match";
import { lookUp, type BarcodeResult } from "@/lib/barcode";
import { normaliseTitle } from "@/lib/film-keys";

export type ScanChoice<T> = { code: string; status: "owned" | "wanted"; film?: T; edition: ScannedEdition };

type Phase =
  | { kind: "camera" }
  | { kind: "looking"; code: string }
  | { kind: "result"; result: BarcodeResult };

type Detector = { detect: (source: HTMLVideoElement) => Promise<string[]> };

async function nativeDetector(): Promise<Detector | null> {
  const Native = (globalThis as unknown as { BarcodeDetector?: { new(options: { formats: string[] }): { detect(source: CanvasImageSource): Promise<{ rawValue: string }[]> }; getSupportedFormats?: () => Promise<string[]> } }).BarcodeDetector;
  if (!Native) return null;
  try {
    const supported = await Native.getSupportedFormats?.() ?? [];
    const formats = ["ean_13", "ean_8", "upc_a", "upc_e"].filter((format) => supported.includes(format));
    if (!formats.length) return null;
    const detector = new Native({ formats });
    return { detect: async (video) => (await detector.detect(video)).map((code) => code.rawValue) };
  } catch {
    return null;
  }
}

let wasmReady: Promise<typeof import("zxing-wasm/reader")> | null = null;
async function wasmDetector(): Promise<Detector> {
  wasmReady ??= import("zxing-wasm/reader").then((zxing) => {
    // Served from Shelf itself, never a CDN.
    zxing.prepareZXingModule({ overrides: { locateFile: (path: string, prefix: string) => path.endsWith(".wasm") ? "/zxing/zxing_reader-3.1.9.wasm" : prefix + path }, fireImmediately: true });
    return zxing;
  });
  const zxing = await wasmReady;
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d", { willReadFrequently: true });
  let tick = 0;
  return {
    detect: async (video) => {
      if (!context || !video.videoWidth) return [];
      const width = video.videoWidth, height = video.videoHeight;
      // Alternate between the middle band at full detail (a barcode held
      // level) and the whole picture (a barcode printed sideways on the
      // case, or held at an angle), which the decoder also tries rotated.
      tick += 1;
      const band = tick % 2 === 1;
      const top = band ? Math.round(height * 0.25) : 0;
      const sourceHeight = band ? Math.round(height * 0.5) : height;
      const scale = Math.min(1, (band ? 1280 : 1080) / Math.max(width, sourceHeight));
      canvas.width = Math.round(width * scale);
      canvas.height = Math.round(sourceHeight * scale);
      context.drawImage(video, 0, top, width, sourceHeight, 0, 0, canvas.width, canvas.height);
      const results = await zxing.readBarcodes(context.getImageData(0, 0, canvas.width, canvas.height), { formats: ["EANUPC"], tryHarder: true, tryRotate: true, maxNumberOfSymbols: 1 });
      return results.filter((result) => result.isValid).map((result) => result.text);
    },
  };
}

function cameraProblem(error: unknown) {
  const name = error instanceof DOMException ? error.name : "";
  if (name === "NotAllowedError" || name === "SecurityError") return "Camera access is off for Shelf. Allow the camera in your browser's site settings, or type the barcode number below.";
  if (name === "NotFoundError" || name === "OverconstrainedError") return "No camera was found on this device. Type the barcode number below.";
  if (name === "NotReadableError") return "The camera is busy in another app. Close it and try again, or type the number below.";
  return "The camera could not start. Type the barcode number below.";
}

type ScannerProps<T> = {
  onOpenChange: (open: boolean) => void;
  films: readonly T[];
  renderCover: (film: T) => ReactNode;
  /** Whether the person already has this film in this format. */
  existing: (film: T, format: string) => "owned" | "wanted" | undefined;
  onChoose: (choice: ScanChoice<T>) => void;
  signedIn: boolean;
};

export function BarcodeScanner<T extends LibraryFilm>({ open, ...props }: ScannerProps<T> & { open: boolean }) {
  // The body mounts each time the scanner opens, so it always starts fresh
  // and the camera stops as soon as it closes.
  return (
    <Dialog open={open} onOpenChange={props.onOpenChange}>
      <DialogContent className="scan-dialog" showCloseButton={false} aria-describedby="scan-help">
        {open && <ScannerBody {...props} />}
      </DialogContent>
    </Dialog>
  );
}

function ScannerBody<T extends LibraryFilm>({ onOpenChange, films, renderCover, existing, onChoose, signedIn }: ScannerProps<T>) {
  const [phase, setPhase] = useState<Phase>({ kind: "camera" });
  const [attempt, setAttempt] = useState(0);
  const [problem, setProblem] = useState("");
  const [cameraOn, setCameraOn] = useState(false);
  const [torch, setTorch] = useState<boolean | null>(null);
  const [typed, setTyped] = useState("");
  const [typedError, setTypedError] = useState("");
  const [picked, setPicked] = useState<T | null>(null);
  const [searching, setSearching] = useState(false);
  const [term, setTerm] = useState("");
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const scanning = phase.kind === "camera";

  async function find(raw: string) {
    const code = normaliseBarcode(raw);
    if (!code) return false;
    setPhase({ kind: "looking", code });
    setPicked(null);
    setSearching(false);
    setTerm("");
    const result = await lookUp(code) ?? { code, status: "unknown" as const };
    setPhase({ kind: "result", result });
    return true;
  }

  // The camera and the reading loop run only while the camera view shows.
  useEffect(() => {
    if (!scanning) return;
    let stopped = false;
    let timer = 0;
    let last = "";
    let lastAt = 0;
    (async () => {
      if (!navigator.mediaDevices?.getUserMedia) {
        setProblem("This browser cannot use the camera here. Type the barcode number below.");
        return;
      }
      let stream: MediaStream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: "environment" }, width: { ideal: 1920 }, height: { ideal: 1080 } } });
      } catch (error) {
        if (!stopped) setProblem(cameraProblem(error));
        return;
      }
      if (stopped) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }
      streamRef.current = stream;
      const track = stream.getVideoTracks()[0];
      const capabilities = (track?.getCapabilities?.() ?? {}) as { torch?: boolean; focusMode?: string[] };
      if (capabilities.torch) setTorch(false);
      if (capabilities.focusMode?.includes("continuous")) track.applyConstraints({ advanced: [{ focusMode: "continuous" } as MediaTrackConstraintSet] }).catch(() => undefined);
      const video = videoRef.current;
      if (!video) return;
      video.srcObject = stream;
      await video.play().catch(() => undefined);
      setCameraOn(true);
      let detector: Detector;
      try {
        detector = (await nativeDetector()) ?? (await wasmDetector());
      } catch {
        if (!stopped) setProblem("Barcode reading is not available in this browser. Type the barcode number below.");
        return;
      }
      const tick = async () => {
        if (stopped) return;
        try {
          for (const raw of await detector.detect(video)) {
            const code = normaliseBarcode(raw);
            if (!code) continue;
            // The same number twice in a row, so a blurred frame cannot add
            // the wrong film.
            const now = performance.now();
            if (code === last && now - lastAt < 2000) {
              stopped = true;
              navigator.vibrate?.(40);
              void find(code);
              return;
            }
            last = code;
            lastAt = now;
          }
        } catch {
          // A frame that could not be read; try the next.
        }
        timer = window.setTimeout(tick, 120);
      };
      void tick();
    })();
    return () => {
      stopped = true;
      window.clearTimeout(timer);
      streamRef.current?.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
      setCameraOn(false);
      setTorch(null);
    };
  }, [scanning, attempt]);

  async function toggleTorch() {
    const track = streamRef.current?.getVideoTracks()[0];
    if (!track || torch === null) return;
    try {
      await track.applyConstraints({ advanced: [{ torch: !torch } as MediaTrackConstraintSet] });
      setTorch(!torch);
    } catch {
      setTorch(null);
    }
  }

  async function submitTyped(event: FormEvent) {
    event.preventDefault();
    setTypedError("");
    if (!(await find(typed))) setTypedError("That isn't a complete barcode. Check the 12 or 13 digits under the bars.");
  }

  const result = phase.kind === "result" ? phase.result : null;
  const found = result?.status === "found" ? result : null;
  const match = useMemo(() => found ? matchLibraryFilm(found.edition, films) : { others: [] as T[] }, [found, films]);
  const film = picked ?? match.best;

  const hits = useMemo(() => {
    const needle = normaliseTitle(term);
    if (needle.length < 2) return [] as T[];
    const out: { film: T; rank: number }[] = [];
    for (const candidate of films) {
      const title = normaliseTitle(candidate.title);
      const bare = title.replace(/^(the|a|an) /, "");
      const rank = title === needle ? 0 : bare === needle ? 1 : title.startsWith(needle) || bare.startsWith(needle) ? 2 : ` ${title}`.includes(` ${needle}`) ? 3 : -1;
      if (rank >= 0) out.push({ film: candidate, rank });
    }
    return out.sort((a, b) => a.rank - b.rank || b.film.year - a.film.year).slice(0, 8).map((entry) => entry.film);
  }, [term, films]);

  const edition: ScannedEdition = found?.edition ?? { title: film?.title ?? "", year: film?.year, format: "Blu-ray", packaging: "Standard", edition: "", label: "" };
  const already = film ? existing(film, edition.format) : undefined;

  // null: add by hand, with whatever the product name gave.
  function choose(status: "owned" | "wanted", chosen: T | null = film ?? null) {
    if (!result) return;
    onChoose({ code: result.code, status, film: chosen ?? undefined, edition: chosen ? { ...edition, title: chosen.title, year: chosen.year } : edition });
  }

  const sourceNote = found ? found.source === "yours" ? "From your earlier scans" : found.source === "shared" ? "Matched from other Shelf collectors' scans" : `Product: “${found.productName}”` : "";
  const details = found ? [edition.format, edition.packaging !== "Standard" ? edition.packaging : "", edition.label, edition.edition].filter(Boolean) : [];
  const showSearch = searching || (result && (!found || !film));

  const filmButton = (candidate: T) => (
    <li key={`${candidate.title}-${candidate.year}`}>
      <button type="button" className="scan-film-option" onClick={() => { setPicked(candidate); setSearching(false); setTerm(""); }}>
        <span className="scan-film-cover" aria-hidden="true">{renderCover(candidate)}</span>
        <span><strong>{candidate.title}</strong><small>{candidate.year}{candidate.director ? ` · ${candidate.director}` : ""}</small></span>
      </button>
    </li>
  );

  return (
    <>
        <div className="scan-top">
          <DialogTitle className="scan-title"><ScanBarcode aria-hidden="true" /> Scan a barcode</DialogTitle>
          <button type="button" className="scan-close" onClick={() => onOpenChange(false)} aria-label="Close scanner"><X /></button>
        </div>

        {phase.kind === "camera" && <>
          <DialogDescription id="scan-help" className="scan-help">Point the camera at the barcode on the back of the case.</DialogDescription>
          <div className={`scan-view${cameraOn ? " is-live" : ""}`}>
            <video ref={videoRef} muted playsInline aria-hidden="true" />
            {cameraOn && <div className="scan-guide" aria-hidden="true"><span /></div>}
            {!cameraOn && !problem && <p className="scan-status" role="status"><LoaderCircle className="spin" aria-hidden="true" /> Starting the camera…</p>}
            {problem && <p className="scan-status is-problem" role="alert">{problem}</p>}
            {torch !== null && <button type="button" className={`scan-torch${torch ? " on" : ""}`} onClick={toggleTorch} aria-pressed={torch}><Flashlight aria-hidden="true" /> <span>{torch ? "Light on" : "Light"}</span></button>}
          </div>
          {problem && <Button type="button" variant="outline" className="scan-retry" onClick={() => { setProblem(""); setAttempt((value) => value + 1); }}><RotateCcw /> Try the camera again</Button>}
          <form className="scan-typed" onSubmit={submitTyped}>
            <label htmlFor="scan-number"><Keyboard aria-hidden="true" /> Or type the number</label>
            <div>
              <Input id="scan-number" inputMode="numeric" autoComplete="off" pattern="[0-9 ]*" value={typed} onChange={(event) => setTyped(event.target.value)} placeholder="e.g. 9317731143458" aria-invalid={Boolean(typedError)} aria-describedby={typedError ? "scan-number-error" : undefined} />
              <Button type="submit" variant="outline">Look up</Button>
            </div>
            {typedError && <p id="scan-number-error" className="scan-error" role="alert">{typedError}</p>}
          </form>
        </>}

        {phase.kind === "looking" && <div className="scan-looking" role="status"><LoaderCircle className="spin" aria-hidden="true" /><p>Looking up <span className="scan-code">{phase.code}</span>…</p><DialogDescription id="scan-help" className="sr-only">Finding the edition for this barcode.</DialogDescription></div>}

        {result && <div className="scan-result">
          <DialogDescription id="scan-help" className="scan-code-line">Barcode <span className="scan-code">{result.code}</span></DialogDescription>

          {film && !searching && <div className="scan-match">
            <span className="scan-match-cover" aria-hidden="true">{renderCover(film)}</span>
            <div>
              <h3>{film.title} <span>({film.year})</span></h3>
              {film.director && <p className="scan-director">{film.director}</p>}
              {details.length > 0 && <ul className="scan-chips" aria-label="Edition">{details.map((detail) => <li key={detail}>{detail}</li>)}</ul>}
              {sourceNote && !picked && <p className="scan-source">{sourceNote}</p>}
            </div>
          </div>}
          {film && !searching && already && <p className="scan-already" role="status">This film is already {already === "owned" ? "in your collection" : "on your wantlist"} as {edition.format}. Adding it again makes a second edition.</p>}
          {film && !searching && <div className="scan-actions">
            <Button type="button" onClick={() => choose("owned")}>Add to collection</Button>
            <Button type="button" variant="outline" onClick={() => choose("wanted")}>Add to wantlist</Button>
            <button type="button" className="scan-link" onClick={() => { setSearching(true); setTerm(""); }}>Not this film?</button>
          </div>}

          {showSearch && <div className="scan-find">
            {!film && !searching && (result.status === "busy"
              ? <p className="scan-note">The barcode database is busy right now. Find the film and Shelf will remember this barcode{signedIn ? " for everyone" : ""}.</p>
              : found
                ? <p className="scan-note">This looks like <strong>{found.productName ?? found.edition.title}</strong>. Which film is it?</p>
                : <p className="scan-note">Nobody has scanned this one yet. Find the film once and Shelf will remember the barcode{signedIn ? " for everyone" : ""}.</p>)}
            {!searching && !film && match.others.length > 0 && <ul className="scan-film-list" aria-label="Possible films">{match.others.map(filmButton)}</ul>}
            <div className="search-box scan-search"><Search aria-hidden="true" /><Input type="search" value={term} onChange={(event) => setTerm(event.target.value)} placeholder="Search the film library" aria-label="Search the film library" autoFocus={searching || !match.others.length} /></div>
            {hits.length > 0 && <ul className="scan-film-list" aria-label="Search results">{hits.map(filmButton)}</ul>}
            {term.trim().length >= 2 && !hits.length && <p className="scan-note">No film by that name in the library.</p>}
            <div className="scan-actions">
              {searching && <button type="button" className="scan-link" onClick={() => setSearching(false)}>Back</button>}
              <button type="button" className="scan-link" onClick={() => choose("owned", null)}>Add it by hand instead</button>
            </div>
          </div>}

          <button type="button" className="scan-again" onClick={() => { setProblem(""); setTyped(""); setPhase({ kind: "camera" }); }}><ScanBarcode aria-hidden="true" /> Scan another</button>
        </div>}
    </>
  );
}
