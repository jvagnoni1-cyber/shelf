"use client";

import { ChevronDown } from "lucide-react";
import { useId } from "react";

// Bookend designs for the shelf page: original film-themed silhouettes, cut
// from "metal" whose finish follows the shelf theme (--be-hi/mid/lo). Each is
// drawn as the LEFT bookend in an 80 x 120 box: art on the left, the upright
// plate on the right (x 74-80) and the base along the bottom (y 114-120). The
// right bookend is the same drawing mirrored.

export const BOOKEND_DESIGNS = [
  ["classic", "Classic"],
  ["camera", "Cine camera"],
  ["reel", "Film reel"],
  ["popcorn", "Popcorn"],
  ["chair", "Director's chair"],
  ["tv", "Retro TV"],
  ["rocket", "Rocket"],
  ["ghost", "Ghost"],
] as const;
export type BookendDesign = (typeof BOOKEND_DESIGNS)[number][0];
// `light` (12.42) is the cabinet's light. It lives here because these settings
// already travel with the shelf: saved, synced and shown to visitors.
export type BookendSettings = { left: BookendDesign; right: BookendDesign; name: string; light: boolean };
export const DEFAULT_BOOKENDS: BookendSettings = { left: "classic", right: "classic", name: "", light: true };
export const ENGRAVING_LIMIT = 14;

export function isBookendDesign(value: unknown): value is BookendDesign {
  return BOOKEND_DESIGNS.some(([id]) => id === value);
}

export function bookendSettingsFrom(value: unknown): BookendSettings {
  if (!value || typeof value !== "object") return DEFAULT_BOOKENDS;
  const raw = value as Record<string, unknown>;
  return {
    left: isBookendDesign(raw.left) ? raw.left : "classic",
    right: isBookendDesign(raw.right) ? raw.right : "classic",
    name: typeof raw.name === "string" ? raw.name.slice(0, ENGRAVING_LIMIT) : "",
    light: raw.light !== false,
  };
}

// Path helpers. Holes are extra sub-paths inside a shape drawn with evenodd.
const circle = (cx: number, cy: number, r: number) => `M${cx - r} ${cy}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;
const rect = (x: number, y: number, w: number, h: number) => `M${x} ${y}h${w}v${h}h${-w}Z`;
const rounded = (x: number, y: number, w: number, h: number, r: number) =>
  `M${x + r} ${y}h${w - 2 * r}a${r} ${r} 0 0 1 ${r} ${r}v${h - 2 * r}a${r} ${r} 0 0 1 ${-r} ${r}h${-(w - 2 * r)}a${r} ${r} 0 0 1 ${-r} ${-r}v${-(h - 2 * r)}a${r} ${r} 0 0 1 ${r} ${-r}Z`;
const ring = (cx: number, cy: number, r: number, count: number, distance: number, hole: number) =>
  Array.from({ length: count }, (_, index) => {
    const angle = (index / count) * Math.PI * 2 - Math.PI / 2;
    return circle(+(cx + Math.cos(angle) * distance).toFixed(2), +(cy + Math.sin(angle) * distance).toFixed(2), hole);
  }).join("") + circle(cx, cy, r);

// Each design is a list of shapes (unioned); a shape may contain holes.
const ART: Record<BookendDesign, string[]> = {
  classic: [],
  camera: [
    circle(22, 22, 13) + ring(22, 22, 3, 4, 8, 2.4),
    circle(47, 25, 10) + ring(47, 25, 2.4, 4, 6, 1.8),
    rect(14, 35, 42, 23) + circle(35, 46.5, 5),
    "M14 40L2 35v24l12-5Z",
    rect(56, 41, 6, 10),
    rect(31, 58, 8, 6),
    "M33 64L19 114h3.5L35.5 64Z",
    "M37 64L51 114h-3.5L34.5 64Z",
    rect(34, 64, 2, 50),
  ],
  reel: [
    circle(28, 84, 24) + ring(28, 84, 5, 5, 13.5, 5),
    rect(40, 54, 32, 26) + rect(45, 60, 22, 2) + rect(45, 66, 16, 2),
    "M38 50L70 37.5l2.4 6.2L40.4 56.2Z" + "M44 47.6l4.6-1.8 3 4.6-4.6 1.8Z" + "M53.4 44l4.6-1.8 3 4.6-4.6 1.8Z" + "M62.8 40.3l4.6-1.8 3 4.6-4.6 1.8Z",
    rect(0, 108, 74, 6) + [4, 14, 24, 34, 44, 54, 64].map((x) => rect(x, 109.6, 4, 2.8)).join(""),
  ],
  popcorn: [
    "M14 62H62L56 114H20Z" + "M24 66h5l-0.6 44h-3.2Z" + "M35.5 66h5v44h-5Z" + "M47 66h5l-1.6 44h-3.2Z",
    [circle(18, 57, 8), circle(30, 51, 9), circle(43, 49, 9), circle(56, 56, 8), circle(37, 40, 8), circle(24, 43, 7), circle(50, 41, 7)].join(""),
  ],
  chair: [
    rect(14, 30, 48, 18),
    rect(14, 30, 4, 44),
    rect(58, 30, 4, 44),
    rect(8, 62, 60, 4),
    rect(10, 72, 56, 6),
    "M14 78h4.5l44 34h-6Z",
    "M62 78h-4.5l-44 34h6Z",
    rect(12, 111, 52, 3),
  ],
  tv: [
    rounded(4, 50, 66, 50, 8) + rounded(10, 56, 44, 38, 6) + circle(62, 64, 3) + circle(62, 76, 3) + rect(59, 86, 6, 2),
    "M37 50L22.5 25.5l2.6-1.5L39.5 48.5Z",
    "M39 50l14-28.5 2.7 1.3L41.6 51.2Z",
    circle(23.5, 24.5, 3.2),
    circle(54.5, 22, 3.2),
    "M14 100h5l-4 14h-5Z",
    "M60 100h-5l4 14h5Z",
  ],
  rocket: [
    "M38 6C53 24 55 56 50 90H26C21 56 23 24 38 6Z" + circle(38, 42, 7.5) + rect(30, 66, 16, 3),
    "M26.5 66L11 98l15.5-6Z",
    "M49.5 66L65 98l-15.5-6Z",
    "M30 90h16l-4 13-4 9-4-9Z",
  ],
  ghost: [
    "M14 112V54C14 26 62 26 62 54V112l-8-8-8 8-8-8-8 8-8-8Z" + circle(30, 58, 5) + circle(46, 58, 5) + "M32 78a6 7 0 1 0 12 0a6 7 0 1 0 -12 0Z",
  ],
};

/** The same drawing as path data, for the shelf picture. */
export function bookendPaths(design: BookendDesign): string[] {
  const classic = design === "classic";
  return [rect(74, classic ? 8 : 20, 6, classic ? 112 : 100), rect(classic ? 40 : 0, 114, classic ? 40 : 80, 6), ...ART[design]];
}

export function BookendArt({ design, side = "left", className }: { design: BookendDesign; side?: "left" | "right"; className?: string }) {
  const gradient = `be-${useId().replace(/:/g, "")}`;
  return (
    <svg className={className} viewBox="0 0 80 120" aria-hidden="true" focusable="false" style={side === "right" ? { transform: "scaleX(-1)" } : undefined}>
      <defs>
        <linearGradient id={gradient} x1="0" y1="0" x2="1" y2="0.35">
          <stop offset="0" style={{ stopColor: "var(--be-hi, #f3d98b)" }} />
          <stop offset="0.45" style={{ stopColor: "var(--be-mid, #c9a24a)" }} />
          <stop offset="1" style={{ stopColor: "var(--be-lo, #7a5a1e)" }} />
        </linearGradient>
      </defs>
      <g fill={`url(#${gradient})`}>
        {bookendPaths(design).map((d, index) => <path key={index} d={d} fillRule="evenodd" />)}
      </g>
    </svg>
  );
}

const nameOf = (design: BookendDesign) => BOOKEND_DESIGNS.find(([id]) => id === design)?.[1] ?? "";

/** The choice of bookends and the engraving, folded away until wanted. */
export function BookendPicker({ value, onChange }: { value: BookendSettings; onChange: (change: Partial<BookendSettings>) => void }) {
  const group = useId();
  return (
    <details className="den-bookends">
      <summary>
        <span className="den-bookends-now" aria-hidden="true"><BookendArt design={value.left} side="left" /><BookendArt design={value.right} side="right" /></span>
        <span className="den-bookends-label"><strong>Bookends</strong><small>{value.left === value.right ? nameOf(value.left) : `${nameOf(value.left)} and ${nameOf(value.right).toLowerCase()}`}{value.name.trim() ? ` · “${value.name.trim()}”` : ""}</small></span>
        <ChevronDown aria-hidden="true" />
      </summary>
      <div className="den-bookends-body">
        {(["left", "right"] as const).map((side) => <fieldset key={side} className="den-bookend-side">
          <legend>{side === "left" ? "Left" : "Right"}</legend>
          <div className="den-bookend-options">
            {BOOKEND_DESIGNS.map(([id, label]) => <label key={id} className="den-bookend-option" title={label}>
              <input type="radio" name={`${group}-${side}`} value={id} checked={value[side] === id} onChange={() => onChange({ [side]: id })} />
              <BookendArt design={id} side={side} />
              <span className="sr-only">{label}</span>
            </label>)}
          </div>
        </fieldset>)}
        <label className="den-engraving">
          <span>Engraving</span>
          <input type="text" value={value.name} maxLength={ENGRAVING_LIMIT} placeholder="The Collection" autoComplete="off" onChange={(event) => onChange({ name: event.target.value })} />
          <small>The words on the shelf&rsquo;s plate, up to {ENGRAVING_LIMIT} letters.</small>
        </label>
      </div>
    </details>
  );
}
