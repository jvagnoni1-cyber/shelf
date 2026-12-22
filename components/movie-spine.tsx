"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import {
  analysePoster, cachedColours, deepen, fallbackColour, knownLogo, logoInk, logoUrl, rememberLogo, richen, textOn,
  type SpineAssets, type SpineColours,
} from "../lib/spine-colours";

// The case on the shelf. One structure for every design: the case shell (its
// plastic, height and thickness by format), the printed spine inside it (the
// design the person chose), the format header, and a light reflection on top.
// Designs only change the printed spine; the shelves around them stay put.

export type SpineDesign = "cinematic" | "filmstrip" | "original" | "archive";
export const DEFAULT_SPINE_DESIGN: SpineDesign = "cinematic";
export const SPINE_DESIGNS: { id: SpineDesign; name: string; blurb: string }[] = [
  { id: "cinematic", name: "Cinematic", blurb: "The poster, edge to edge" },
  { id: "filmstrip", name: "Filmstrip", blurb: "Charcoal, with a strip of art" },
  { id: "original", name: "Original", blurb: "The film's own logo and colour" },
  { id: "archive", name: "Archive", blurb: "White, numbered like a library" },
];
export function isSpineDesign(value: unknown): value is SpineDesign {
  return value === "cinematic" || value === "filmstrip" || value === "original" || value === "archive";
}

export type SpineFilm = {
  id: string; // stable per edition: picks the fallback colour
  key: string; // the film, for its logo
  title: string;
  year?: number;
  coverSrc: string;
  format?: string;
  label?: string;
  packaging?: string;
  edition?: string;
  discs?: number;
  catalogue?: number; // acquisition number, for Archive
  assets?: SpineAssets;
};

type Disc = "dvd" | "vhs" | "bluray" | "uhd" | "plain";
type Shell = Disc | "steel" | "criterion";
export type CaseInfo = { disc: Disc; shell: Shell; boxSet: boolean; ratio: number; thickness: number };

// Heights against a DVD case (the tallest), kept close so a shelf reads as
// one clean line; thickness against a DVD spine.
const RATIO: Record<Shell, number> = { dvd: 1, vhs: 0.99, bluray: 0.94, uhd: 0.94, steel: 0.95, criterion: 0.96, plain: 0.97 };
const THICKNESS: Record<Shell, number> = { dvd: 1, vhs: 1.55, bluray: 0.9, uhd: 0.92, steel: 0.84, criterion: 0.96, plain: 1 };

export function caseInfo({ format = "", label = "", packaging = "", edition = "", discs = 0 }: Pick<SpineFilm, "format" | "label" | "packaging" | "edition" | "discs">): CaseInfo {
  const disc: Disc = /vhs/i.test(format) ? "vhs" : /4k|uhd/i.test(format) ? "uhd" : /blu/i.test(format) ? "bluray" : /dvd/i.test(format) ? "dvd" : "plain";
  const shell: Shell = disc === "vhs" ? "vhs" : /steel/i.test(`${packaging} ${edition}`) ? "steel" : /criterion/i.test(label) ? "criterion" : disc;
  const boxSet = /\bbox(ed)?[\s-]*set\b|\bboxset\b/i.test(`${packaging} ${edition}`) || discs >= 4;
  return { disc, shell, boxSet, ratio: RATIO[shell], thickness: boxSet ? 1.8 : THICKNESS[shell] };
}

// One observer for every spine: art loads only for shelves near the screen.
let observer: IntersectionObserver | null = null;
const watchers = new Map<Element, () => void>();
function watch(element: Element, onVisible: () => void) {
  if (typeof IntersectionObserver === "undefined") { onVisible(); return () => {}; }
  observer ??= new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      watchers.get(entry.target)?.();
      watchers.delete(entry.target);
      observer?.unobserve(entry.target);
    }
  }, { rootMargin: "400px 200px" });
  watchers.set(element, onVisible);
  observer.observe(element);
  return () => { watchers.delete(element); observer?.unobserve(element); };
}

function useNearScreen(eager: boolean) {
  const ref = useRef<HTMLSpanElement>(null);
  const [near, setNear] = useState(eager);
  useEffect(() => {
    const element = ref.current;
    if (!element || near) return;
    return watch(element, () => setNear(true));
  }, [near]);
  return [ref, near] as const;
}

function useSpineColours(src: string, active: boolean) {
  const [result, setResult] = useState<{ src: string; colours: SpineColours | null } | null>(null);
  const known = cachedColours(src) ?? (result?.src === src ? result.colours : undefined);
  useEffect(() => {
    if (!active || !src || cachedColours(src)) return;
    let live = true;
    void analysePoster(src).then((colours) => { if (live) setResult({ src, colours }); });
    return () => { live = false; };
  }, [src, active]);
  return known ?? undefined;
}

// Whether this Worker can fetch logos at all (asked once per visit), so a
// missing key is never remembered as "this film has no logo".
let logoService: Promise<boolean> | null = null;
function logosAvailable() {
  logoService ??= fetch("/api/logo?status=1").then((response) => response.ok ? response.json() : { configured: false }).then((body) => Boolean(body?.configured)).catch(() => false);
  return logoService;
}

/** Splits a long title into two lines (three for very long ones), breaking
 * at spaces so the lines come out about even. */
export function titleLines(title: string, maxSingle = 21): string[] {
  const text = title.replace(/\s+/g, " ").trim();
  if (text.length <= maxSingle || !text.includes(" ")) return [text];
  const count = text.length > maxSingle * 2.2 ? 3 : 2;
  const words = text.split(" ");
  const target = text.length / count;
  const lines: string[] = [];
  let line = "";
  for (const [index, word] of words.entries()) {
    const next = line ? `${line} ${word}` : word;
    const left = words.length - index; // words still to place, this one included
    // Start a new line when this word would overshoot the target more than
    // stopping short does, keeping a word for every line still to come.
    if (line && lines.length < count - 1 && Math.abs(next.length - target) > Math.abs(line.length - target) && left >= count - 1 - lines.length) {
      lines.push(line);
      line = word;
    } else line = next;
  }
  lines.push(line);
  return lines;
}

function SpineTitle({ title, className = "" }: { title: string; className?: string }) {
  const lines = titleLines(title);
  const chars = Math.max(4, ...lines.map((line) => line.length));
  return (
    <span className={`ms-title ${className}`} style={{ "--chars": chars, "--lines": lines.length } as CSSProperties}>
      {lines.map((line, index) => <span key={index}>{line}</span>)}
    </span>
  );
}

const HEADER: Record<Disc, { main: string; sub?: string; short?: string }> = {
  bluray: { main: "Blu-ray", sub: "DISC", short: "BD" },
  uhd: { main: "4K", sub: "ULTRA HD" },
  dvd: { main: "DVD", sub: "VIDEO" },
  vhs: { main: "VHS", sub: "VIDEO TAPE" },
  plain: { main: "" },
};

/** The top of the case, printed the way each format's packaging is. */
export function FormatHeader({ info, ink = false }: { info: CaseInfo; ink?: boolean }) {
  const criterion = info.shell === "criterion";
  const text = HEADER[info.disc];
  if (!criterion && !text.main) return null;
  return (
    <span className={`ms-header hdr-${info.disc}${criterion ? " hdr-criterion" : ""}${ink ? " hdr-ink" : ""}`}>
      {criterion ? <span className="ms-c">C</span> : <>
        <span className="hdr-main">{info.disc === "bluray" && <span className="hdr-disc" />}{text.short ? <><span className="hdr-long">{text.main}</span><span className="hdr-short">{text.short}</span></> : text.main}</span>
        {text.sub && <span className="hdr-sub">{text.sub}</span>}
      </>}
    </span>
  );
}

export function CaseReflections() {
  return <span className="ms-refl" />;
}

function Art({ src, onFail, className }: { src: string; onFail: () => void; className: string }) {
  return <img className={className} src={src} alt="" loading="lazy" decoding="async" draggable={false} onError={onFail} />;
}

type DesignProps = { film: SpineFilm; info: CaseInfo; art: string; near: boolean; onArtFail: () => void; colours?: SpineColours };

export function CinematicSpine({ film, info, art, near, onArtFail }: DesignProps) {
  return <>
    {near && art && <Art className="ms-art ms-art-full" src={art} onFail={onArtFail} />}
    <span className="ms-shade" />
    <FormatHeader info={info} />
    <SpineTitle title={film.title} />
  </>;
}

export function FilmstripSpine({ film, info, art, near, onArtFail }: DesignProps) {
  return <>
    <FormatHeader info={info} />
    <SpineTitle title={film.title} />
    <span className="ms-strip">{near && art && <Art className="ms-art" src={art} onFail={onArtFail} />}</span>
  </>;
}

export function OriginalSpine({ film, info, near }: DesignProps) {
  const [logo, setLogo] = useState<"unknown" | "none" | "light" | "dark">(() => knownLogo(film.key) ?? "unknown");
  // Logos are asked for only when this Worker can fetch them at all.
  const [service, setService] = useState<boolean | null>(null);
  useEffect(() => {
    if (!near || logo !== "unknown") return;
    let live = true;
    void logosAvailable().then((ok) => { if (live) setService(ok); });
    return () => { live = false; };
  }, [near, logo]);
  const shown = logo === "light" || logo === "dark" ? logo : service === false ? "none" : logo;
  const wanted = near && (shown === "light" || shown === "dark" || (shown === "unknown" && service === true));
  return <>
    <FormatHeader info={info} />
    {wanted && <span className={`ms-logo${shown === "dark" ? " ink-dark" : ""}${shown === "unknown" ? " loading" : ""}`}>
      <img src={logoUrl(film.title, film.year)} alt="" decoding="async" draggable={false}
        onLoad={(event) => { const ink = logoInk(event.currentTarget); rememberLogo(film.key, ink); setLogo(ink); }}
        onError={() => { setLogo("none"); if (service) rememberLogo(film.key, "none"); }} />
    </span>}
    {/* The text title stands in until the logo arrives (or if there is none). */}
    {(shown === "none" || shown === "unknown") && <SpineTitle title={film.title} />}
  </>;
}

export function ArchiveSpine({ film, info }: DesignProps) {
  return <>
    <span className="ms-cat">{film.catalogue ? String(film.catalogue).padStart(4, "0") : "—"}</span>
    <SpineTitle title={film.title} />
    <span className="ms-band" />
    <FormatHeader info={info} ink />
  </>;
}

const DESIGNS = { cinematic: CinematicSpine, filmstrip: FilmstripSpine, original: OriginalSpine, archive: ArchiveSpine };

/** A film's case, spine out. Fills its parent; the parent sets the slot. */
export function MovieSpine({ film, design, className = "", eager = false }: { film: SpineFilm; design: SpineDesign; className?: string; /** Draw the art at once: this spine is already on screen. */ eager?: boolean }) {
  const info = caseInfo(film);
  const [ref, near] = useNearScreen(eager);
  // Poster first, then the backdrop; a failed image drops to the next.
  const sources = [film.coverSrc, film.assets?.posterUrl, film.assets?.backdropUrl].filter((value): value is string => Boolean(value));
  const [failed, setFailed] = useState<string[]>([]);
  const art = sources.find((src) => !failed.includes(src)) ?? "";
  const colours = useSpineColours(art, near);
  const dominant = film.assets?.dominantColour || colours?.dominant || fallbackColour(film.id || film.key);
  const accent = film.assets?.accentColour || colours?.accent || dominant;
  const deep = deepen(dominant, 0.17);
  const Design = DESIGNS[design];
  const style = {
    "--r": info.ratio,
    "--deep": deep,
    "--deep-ink": film.assets?.textColour || textOn(deep),
    "--band": richen(dominant),
    "--accent": accent,
    "--fx": `${colours?.focusX ?? 50}%`,
    "--fy": `${colours?.focusY ?? 35}%`,
  } as CSSProperties;
  return (
    <span ref={ref} className={`ms ms-${design} shell-${info.shell} disc-${info.disc}${info.boxSet ? " boxset" : ""}${art ? "" : " no-art"} ${className}`} style={style} aria-hidden="true">
      <span className="ms-case">
        <span className="ms-insert">
          <Design film={film} info={info} art={art} near={near} colours={colours} onArtFail={() => setFailed((list) => [...list, art])} />
        </span>
        <CaseReflections />
      </span>
    </span>
  );
}
