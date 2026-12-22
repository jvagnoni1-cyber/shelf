// The four printed spine designs (drawn in components/movie-spine.tsx).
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
