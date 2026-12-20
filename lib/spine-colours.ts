// Colours for the spine designs, read from each poster once and remembered.
//
// The dominant colour is the strongest hue in the poster (a saturation- and
// brightness-weighted hue histogram, so a brown average never wins over the
// red that the eye actually sees). The focus column is where the poster has
// the most going on, so a narrow spine crop shows a face or the title, not
// empty sky. Everything here is pure except `analysePoster` (canvas) and the
// cache helpers (localStorage).

export type SpineColours = {
  dominant: string; // a hex colour from the poster
  accent: string; // a second, different hue when there is one
  focusX: number; // 0–100, the busiest column of the poster
  focusY: number; // 0–100, the busiest row of the poster
};

export type SpineAssets = {
  posterUrl?: string;
  backdropUrl?: string;
  logoUrl?: string;
  dominantColour?: string;
  accentColour?: string;
  textColour?: string;
};

const CACHE_KEY = "disc-archive:spine-colours:v1";
const CACHE_LIMIT = 4000;

type Rgb = [number, number, number];

export function hex([r, g, b]: Rgb) {
  return `#${[r, g, b].map((value) => Math.max(0, Math.min(255, Math.round(value))).toString(16).padStart(2, "0")).join("")}`;
}

export function rgbOf(colour: string): Rgb | null {
  const short = colour.match(/^#([0-9a-f])([0-9a-f])([0-9a-f])$/i);
  if (short) return [parseInt(short[1] + short[1], 16), parseInt(short[2] + short[2], 16), parseInt(short[3] + short[3], 16)];
  const long = colour.match(/^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i);
  if (long) return [parseInt(long[1], 16), parseInt(long[2], 16), parseInt(long[3], 16)];
  const fn = colour.match(/rgba?\(\s*(\d+)[,\s]+(\d+)[,\s]+(\d+)/i);
  if (fn) return [Number(fn[1]), Number(fn[2]), Number(fn[3])];
  return null;
}

function rgbToHsl([r, g, b]: Rgb): [number, number, number] {
  const red = r / 255, green = g / 255, blue = b / 255;
  const max = Math.max(red, green, blue), min = Math.min(red, green, blue);
  const light = (max + min) / 2;
  if (max === min) return [0, 0, light];
  const delta = max - min;
  const sat = light > 0.5 ? delta / (2 - max - min) : delta / (max + min);
  const hue = max === red ? (green - blue) / delta + (green < blue ? 6 : 0) : max === green ? (blue - red) / delta + 2 : (red - green) / delta + 4;
  return [hue * 60, sat, light];
}

function hslToRgb(hue: number, sat: number, light: number): Rgb {
  const chroma = (1 - Math.abs(2 * light - 1)) * sat;
  const part = chroma * (1 - Math.abs(((hue / 60) % 2) - 1));
  const base = light - chroma / 2;
  const [r, g, b] = hue < 60 ? [chroma, part, 0] : hue < 120 ? [part, chroma, 0] : hue < 180 ? [0, chroma, part] : hue < 240 ? [0, part, chroma] : hue < 300 ? [part, 0, chroma] : [chroma, 0, part];
  return [(r + base) * 255, (g + base) * 255, (b + base) * 255];
}

/** Relative luminance, 0 (black) to 1 (white). */
export function luminance(colour: string) {
  const rgb = rgbOf(colour);
  if (!rgb) return 0;
  const [r, g, b] = rgb.map((value) => {
    const channel = value / 255;
    return channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** A deep version of a colour, for a spine painted in the poster's colour. */
export function deepen(colour: string, lightness = 0.2) {
  const rgb = rgbOf(colour);
  if (!rgb) return colour;
  const [hue, sat] = rgbToHsl(rgb);
  return hex(hslToRgb(hue, Math.min(0.75, sat * 0.95), lightness));
}

/** A band colour that stays rich on a white spine. */
export function richen(colour: string) {
  const rgb = rgbOf(colour);
  if (!rgb) return colour;
  const [hue, sat, light] = rgbToHsl(rgb);
  if (sat < 0.12) return hex(hslToRgb(hue, sat, Math.min(light, 0.3)));
  return hex(hslToRgb(hue, Math.max(sat, 0.5), Math.min(Math.max(light, 0.32), 0.52)));
}

/** Black or white text, whichever reads better on the colour. */
export function textOn(colour: string) {
  return luminance(colour) > 0.36 ? "#111111" : "#ffffff";
}

function hashOf(text: string) {
  let hash = 2166136261;
  for (let index = 0; index < text.length; index += 1) {
    hash ^= text.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

/** The colour a film gets when its poster has none to give (or no poster):
 * always the same for the same film. */
export function fallbackColour(id: string) {
  const hash = hashOf(id);
  return hex(hslToRgb(hash % 360, 0.42 + ((hash >>> 9) % 20) / 100, 0.34 + ((hash >>> 17) % 10) / 100));
}

/** Reads colours from raw RGBA pixels (width × height). Pure, so it is tested
 * without a browser. */
export function coloursFromPixels(data: ArrayLike<number>, width: number, height: number): SpineColours {
  const bins = new Float64Array(24);
  const binRgb: number[][] = Array.from({ length: 24 }, () => [0, 0, 0]);
  const column = new Float64Array(width);
  const row = new Float64Array(height);
  let greyR = 0, greyG = 0, greyB = 0, greyWeight = 0;
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const index = (y * width + x) * 4;
      const rgb: Rgb = [data[index], data[index + 1], data[index + 2]];
      const [hue, sat, light] = rgbToHsl(rgb);
      const value = Math.max(rgb[0], rgb[1], rgb[2]) / 255;
      // Strong, mid-bright colours count most; near-black and near-white barely.
      const weight = sat * value * (1 - Math.abs(light - 0.5) * 1.2);
      // Interest: colour, plus contrast with the neighbour to the left.
      const left = x > 0 ? (y * width + x - 1) * 4 : index;
      const edge = (Math.abs(data[index] - data[left]) + Math.abs(data[index + 1] - data[left + 1]) + Math.abs(data[index + 2] - data[left + 2])) / 765;
      column[x] += weight + edge * 2;
      row[y] += weight + edge * 2;
      if (sat > 0.18 && light > 0.1 && light < 0.92) {
        const bin = Math.floor(hue / 15) % 24;
        bins[bin] += weight;
        binRgb[bin][0] += rgb[0] * weight;
        binRgb[bin][1] += rgb[1] * weight;
        binRgb[bin][2] += rgb[2] * weight;
      } else {
        greyR += rgb[0]; greyG += rgb[1]; greyB += rgb[2]; greyWeight += 1;
      }
    }
  }
  // Neighbouring hue bins pull together so a red split across two bins wins.
  const smoothed = Array.from(bins, (value, bin) => value + 0.5 * (bins[(bin + 23) % 24] + bins[(bin + 1) % 24]));
  const total = bins.reduce((sum, value) => sum + value, 0);
  const pixels = width * height;
  const colourOf = (bin: number): Rgb => {
    const weight = bins[bin] || 1;
    return [binRgb[bin][0] / weight, binRgb[bin][1] / weight, binRgb[bin][2] / weight];
  };
  const order = smoothed.map((value, bin) => [value, bin]).sort((a, b) => b[0] - a[0]).map(([, bin]) => bin).filter((bin) => bins[bin] > 0);
  let dominant: Rgb;
  // A mostly black-and-white poster keeps its grey rather than a stray hue.
  if (!order.length || total / pixels < 0.02) dominant = greyWeight ? [greyR / greyWeight, greyG / greyWeight, greyB / greyWeight] : [40, 40, 44];
  else dominant = colourOf(order[0]);
  const accentBin = order.find((bin) => order.length && Math.min(Math.abs(bin - order[0]), 24 - Math.abs(bin - order[0])) >= 3 && bins[bin] > bins[order[0]] * 0.15);
  const accent = accentBin === undefined ? hex(dominant) : hex(colourOf(accentBin));
  const peak = (values: Float64Array) => {
    // A soft window so one bright pixel does not move the crop.
    let best = 0, bestScore = -1;
    for (let index = 0; index < values.length; index += 1) {
      let score = 0;
      for (let offset = -2; offset <= 2; offset += 1) score += values[Math.min(values.length - 1, Math.max(0, index + offset))] * (offset === 0 ? 2 : 1);
      if (score > bestScore) { bestScore = score; best = index; }
    }
    return Math.round(((best + 0.5) / values.length) * 100);
  };
  // Keep the crop away from the very edges, where posters have borders.
  const focusX = Math.min(85, Math.max(15, peak(column)));
  const focusY = Math.min(80, Math.max(20, peak(row)));
  return { dominant: hex(dominant), accent, focusX, focusY };
}

// ---- Cache ----------------------------------------------------------------

let memory: Map<string, SpineColours> | null = null;
let saveTimer: ReturnType<typeof setTimeout> | null = null;

function cache() {
  if (memory) return memory;
  memory = new Map();
  try {
    const raw = JSON.parse(localStorage.getItem(CACHE_KEY) || "[]");
    if (Array.isArray(raw)) for (const entry of raw) {
      if (Array.isArray(entry) && typeof entry[0] === "string" && typeof entry[1] === "string" && typeof entry[2] === "string") {
        memory.set(entry[0], { dominant: entry[1], accent: entry[2], focusX: Number(entry[3]) || 50, focusY: Number(entry[4]) || 40 });
      }
    }
  } catch { /* Start with an empty cache. */ }
  return memory;
}

function save() {
  if (saveTimer) return;
  saveTimer = setTimeout(() => {
    saveTimer = null;
    const entries = [...cache().entries()].slice(-CACHE_LIMIT).map(([src, value]) => [src, value.dominant, value.accent, value.focusX, value.focusY]);
    try { localStorage.setItem(CACHE_KEY, JSON.stringify(entries)); } catch { /* The cache is optional. */ }
  }, 1500);
}

export function cachedColours(src: string) {
  if (!src || typeof window === "undefined") return undefined;
  return cache().get(src);
}

const pending = new Map<string, Promise<SpineColours | null>>();

/** Reads a poster's colours (once per image, shared by every spine). */
export function analysePoster(src: string): Promise<SpineColours | null> {
  const known = cachedColours(src);
  if (known) return Promise.resolve(known);
  const waiting = pending.get(src);
  if (waiting) return waiting;
  const job = new Promise<SpineColours | null>((resolve) => {
    const image = new Image();
    image.decoding = "async";
    image.onload = () => {
      try {
        const width = 24, height = 36;
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const context = canvas.getContext("2d", { willReadFrequently: true });
        if (!context) return resolve(null);
        context.drawImage(image, 0, 0, width, height);
        const result = coloursFromPixels(context.getImageData(0, 0, width, height).data, width, height);
        cache().set(src, result);
        save();
        resolve(result);
      } catch {
        resolve(null);
      }
    };
    image.onerror = () => resolve(null);
    image.src = src;
  }).finally(() => pending.delete(src));
  pending.set(src, job);
  return job;
}

// ---- Logos ----------------------------------------------------------------

const LOGO_KEY = "disc-archive:spine-logos:v1";
type LogoState = "none" | "light" | "dark";
let logoMemory: Map<string, { state: LogoState; at: number }> | null = null;
// A film with no logo is asked about again after a month.
const LOGO_RETRY = 30 * 24 * 3600 * 1000;

function logos() {
  if (logoMemory) return logoMemory;
  logoMemory = new Map();
  try {
    const raw = JSON.parse(localStorage.getItem(LOGO_KEY) || "{}");
    if (raw && typeof raw === "object") for (const [key, value] of Object.entries(raw)) {
      if (Array.isArray(value) && (value[0] === "none" || value[0] === "light" || value[0] === "dark")) logoMemory.set(key, { state: value[0], at: Number(value[1]) || 0 });
    }
  } catch { /* Start empty. */ }
  return logoMemory;
}

let logoSaveTimer: ReturnType<typeof setTimeout> | null = null;
function saveLogos() {
  if (logoSaveTimer) return;
  logoSaveTimer = setTimeout(() => {
    logoSaveTimer = null;
    const entries = [...logos().entries()].slice(-CACHE_LIMIT).map(([key, value]) => [key, [value.state, value.at]]);
    try { localStorage.setItem(LOGO_KEY, JSON.stringify(Object.fromEntries(entries))); } catch { /* Optional. */ }
  }, 1500);
}

/** What is known about a film's logo: "none" (use the text title), "light"
 * or "dark" (the logo's own ink), or undefined (not asked yet). */
export function knownLogo(key: string): LogoState | undefined {
  if (typeof window === "undefined") return undefined;
  const entry = logos().get(key);
  if (!entry) return undefined;
  if (entry.state === "none" && Date.now() - entry.at > LOGO_RETRY) return undefined;
  return entry.state;
}

export function rememberLogo(key: string, state: LogoState) {
  logos().set(key, { state, at: Date.now() });
  saveLogos();
}

export function logoUrl(title: string, year?: number) {
  const params = new URLSearchParams({ title });
  if (year) params.set("year", String(year));
  return `/api/logo?${params}`;
}

/** Whether a loaded logo image is mostly dark ink (so it needs to be shown
 * light on a dark spine). */
export function logoInk(image: HTMLImageElement): LogoState {
  try {
    const width = 32, height = 12;
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d", { willReadFrequently: true });
    if (!context) return "light";
    context.drawImage(image, 0, 0, width, height);
    const data = context.getImageData(0, 0, width, height).data;
    let total = 0, weight = 0;
    for (let index = 0; index < data.length; index += 4) {
      const alpha = data[index + 3] / 255;
      total += (0.299 * data[index] + 0.587 * data[index + 1] + 0.114 * data[index + 2]) * alpha;
      weight += alpha;
    }
    return weight && total / weight < 90 ? "dark" : "light";
  } catch {
    return "light";
  }
}
