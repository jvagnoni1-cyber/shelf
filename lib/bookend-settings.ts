// What a shelf's bookends, engraving and light are set to. The drawings are in
// components/bookends.tsx.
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
