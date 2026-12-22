// The shelf page as a picture to share (1080 × 1350): the person's cabinet,
// spine design, bookends and engraving, drawn on their own device. It follows
// the CSS in globals.css ("MovieSpine" and the shelf themes) closely enough to
// read as the same shelf; nothing is uploaded.
import { bookendPaths, type BookendDesign, type BookendSettings } from "../components/bookends";
import type { ShelfBook } from "../components/display-shelf";
import { caseInfo, titleLines, type CaseInfo, type SpineDesign } from "../components/movie-spine";
import { analysePoster, deepen, fallbackColour, knownLogo, logoUrl, richen, textOn } from "./spine-colours";

const W = 1080, H = 1350;
type Theme = "den" | "gallery" | "noir" | "neon";
type Stops = [number, string][];
type Look = { bg: string; ink: string; soft: string; wall: Stops; frame: Stops; glow: string; plank: Stops; lamp: Stops; plate: Stops; plateInk: string; metal: [string, string, string]; metalRight?: [string, string, string]; neon?: boolean };

const LOOKS: Record<Theme, Look> = {
  den: { bg: "#170b08", ink: "#f6ead6", soft: "#c9ad86", wall: [[0, "#3d1416"], [1, "#2a0d0f"]], frame: [[0, "#2a140b"], [0.07, "#6b3a22"], [0.5, "#4e2814"], [0.93, "#6b3a22"], [1, "#2a140b"]], glow: "255, 206, 140", plank: [[0, "#f1d488"], [0.05, "#9a7228"], [0.09, "#8a4e2c"], [0.35, "#6a3a1f"], [0.7, "#4a2512"], [1, "#2e160a"]], lamp: [[0, "#8a6b2d"], [0.45, "#f5d78a"], [1, "#9a7631"]], plate: [[0, "#fbe7a6"], [0.5, "#d4af5a"], [1, "#9c7a2e"]], plateInk: "#3a210c", metal: ["#fbe7a6", "#d4af5a", "#6e4f17"] },
  gallery: { bg: "#e9e7e2", ink: "#161616", soft: "#6a6862", wall: [[0, "#f4f2ee"], [1, "#e4e1db"]], frame: [[0, "#cdb08a"], [0.1, "#e6d2b3"], [0.5, "#d9c09c"], [0.9, "#e6d2b3"], [1, "#cdb08a"]], glow: "255, 255, 255", plank: [[0, "#f1e2c8"], [0.18, "#e1c9a3"], [0.6, "#d3b78d"], [1, "#b99a6e"]], lamp: [[0, "#161616"], [1, "#161616"]], plate: [[0, "#161616"], [1, "#161616"]], plateInk: "#f4f2ee", metal: ["#4a4a4a", "#1c1c1c", "#000000"] },
  noir: { bg: "#060709", ink: "#f1f3f6", soft: "#8b929d", wall: [[0, "#0d0e11"], [1, "#08090b"]], frame: [[0, "#2a2d33"], [0.06, "#6b717b"], [0.3, "#1a1c20"], [0.7, "#1a1c20"], [0.94, "#6b717b"], [1, "#2a2d33"]], glow: "170, 190, 255", plank: [[0, "#3b3f46"], [0.12, "#16181c"], [0.6, "#0c0d10"], [1, "#050607"]], lamp: [[0, "#8d96a3"], [0.45, "#eef2f7"], [1, "#9aa3ae"]], plate: [[0, "#f1f4f8"], [0.55, "#b6bec9"], [1, "#8d96a3"]], plateInk: "#15171b", metal: ["#ffffff", "#b8c0cb", "#555c66"] },
  neon: { bg: "#07060d", ink: "#f6f2ff", soft: "#a198c4", wall: [[0, "#141022"], [1, "#0b0912"]], frame: [[0, "#ff2bd6"], [0.5, "#7b5cff"], [1, "#00d4ff"]], glow: "155, 123, 255", plank: [[0, "#24203a"], [0.4, "#15121f"], [1, "#0b0912"]], lamp: [[0, "#ff2bd6"], [1, "#00d4ff"]], plate: [[0, "#15121f"], [1, "#15121f"]], plateInk: "#ffffff", metal: ["#ffffff", "#ffd6f5", "#ff7ad9"], metalRight: ["#ffffff", "#c9f6ff", "#36d9ff"], neon: true },
};

function load(src: string) {
  return new Promise<HTMLImageElement | null>((done) => {
    if (!src) { done(null); return; }
    const image = new Image();
    image.onload = () => done(image);
    image.onerror = () => done(null);
    image.src = src;
  });
}

/** A dark logo in white, for a dark case (Safari has no canvas filters). */
function whitened(logo: HTMLImageElement) {
  const copy = document.createElement("canvas");
  copy.width = logo.naturalWidth; copy.height = logo.naturalHeight;
  const ink = copy.getContext("2d");
  if (!ink) return logo;
  ink.drawImage(logo, 0, 0);
  ink.globalCompositeOperation = "source-in";
  ink.fillStyle = "#fff"; ink.fillRect(0, 0, copy.width, copy.height);
  return copy;
}

export async function shelfImage({ books, design, bookends, theme, name }: { books: ShelfBook[]; design: SpineDesign; bookends: BookendSettings; theme: Theme; name: string }): Promise<Blob> {
  const look = LOOKS[theme];
  const css = getComputedStyle(document.documentElement);
  const family = (variable: string, fallback: string) => css.getPropertyValue(variable).trim() || fallback;
  const spineFont = family("--spine-font", "sans-serif"), display = family("--display", "sans-serif");
  const serif = theme === "den" ? "Georgia, 'Times New Roman', serif" : display;
  await Promise.all([document.fonts?.load(`700 30px ${spineFont}`), document.fonts?.load(`800 60px ${display}`), document.fonts?.ready]).catch(() => undefined);
  const cases = await Promise.all(books.map(async (book) => {
    const [art, colours] = await Promise.all([load(book.coverSrc), book.coverSrc ? analysePoster(book.coverSrc).catch(() => null) : null]);
    const known = design === "original" ? knownLogo(book.key) : undefined;
    const logo = known === "light" || known === "dark" ? await load(logoUrl(book.title, book.year)) : null;
    return { book, info: caseInfo(book), art, colours, logo, darkLogo: known === "dark" };
  }));

  const canvas = document.createElement("canvas");
  canvas.width = W; canvas.height = H;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("No canvas");
  const c = context;
  const linear = (x0: number, y0: number, x1: number, y1: number, stops: Stops) => { const fill = c.createLinearGradient(x0, y0, x1, y1); for (const [at, colour] of stops) fill.addColorStop(at, colour); return fill; };
  const box = (x: number, y: number, w: number, h: number, r: number | number[], fill: string | CanvasGradient) => { c.fillStyle = fill; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); };
  const write = (value: string, x: number, y: number, font: string, colour: string, max = W - 160) => {
    c.font = font; c.fillStyle = colour; c.textAlign = "center"; c.textBaseline = "middle";
    let shown = value;
    while (shown.length > 1 && c.measureText(shown).width > max) shown = `${shown.replace(/…$/, "").slice(0, -1).trimEnd()}…`;
    c.fillText(shown, x, y);
  };

  // Room
  c.fillStyle = look.bg; c.fillRect(0, 0, W, H);
  const glow = c.createRadialGradient(W / 2, 260, 0, W / 2, 260, 760);
  glow.addColorStop(0, `rgba(${look.glow}, ${theme === "gallery" ? 0.8 : 0.16})`); glow.addColorStop(1, `rgba(${look.glow}, 0)`);
  c.fillStyle = glow; c.fillRect(0, 0, W, H);
  write(name.trim() || "My shelf", W / 2, 132, `${theme === "den" ? 600 : 800} 82px ${serif}`, look.ink);
  write(`${books.length} ${books.length === 1 ? "film" : "films"} on display`, W / 2, 206, `500 30px ${display}`, look.soft);

  // Cabinet
  const left = 48, top = 292, width = W - 96, height = 880, frame = look.neon ? 8 : 24;
  c.save();
  c.shadowColor = look.neon ? "rgba(155, 80, 255, .9)" : theme === "gallery" ? "rgba(0, 0, 0, .3)" : "rgba(0, 0, 0, .8)"; c.shadowBlur = 60; c.shadowOffsetY = look.neon ? 0 : 24;
  box(left, top, width, height, 8, linear(left, 0, left + width, 0, look.frame));
  c.restore();
  const inner = { x: left + frame, y: top + frame, w: width - 2 * frame, h: height - 2 * frame };
  c.fillStyle = linear(0, inner.y, 0, inner.y + inner.h, look.wall); c.fillRect(inner.x, inner.y, inner.w, inner.h);
  if (theme === "den") {
    c.fillStyle = "rgba(212, 175, 90, .08)";
    for (let y = inner.y + 28; y < inner.y + inner.h; y += 56) for (let x = inner.x + 28; x < inner.x + inner.w; x += 56) { c.beginPath(); c.arc(x, y, 5, 0, Math.PI * 2); c.fill(); }
    c.strokeStyle = "rgba(212, 175, 90, .6)"; c.lineWidth = 2; c.strokeRect(inner.x, inner.y, inner.w, inner.h);
    box(left - 18, top - 26, width + 36, 40, 5, linear(0, top - 26, 0, top + 14, [[0, "#8a5634"], [0.3, "#5a311a"], [0.46, "#6e3e22"], [0.66, "#3e1f0f"], [0.68, "#e9c877"], [0.76, "#8a6420"], [0.78, "#57301a"], [1, "#3e1f0f"]]));
  }
  if (theme !== "gallery") { c.fillStyle = linear(0, inner.y, 0, inner.y + 110, [[0, "rgba(0, 0, 0, .6)"], [1, "rgba(0, 0, 0, 0)"]]); c.fillRect(inner.x, inner.y, inner.w, 110); }
  c.save(); c.beginPath(); c.rect(inner.x, inner.y, inner.w, inner.h); c.clip();
  const light = c.createRadialGradient(W / 2, inner.y, 0, W / 2, inner.y, 620);
  light.addColorStop(0, `rgba(${look.glow}, ${theme === "gallery" ? 0.95 : 0.34})`); light.addColorStop(1, `rgba(${look.glow}, 0)`);
  c.fillStyle = light; c.fillRect(inner.x, inner.y, inner.w, inner.h); c.restore();
  box(W / 2 - 170, inner.y + 26, 340, 12, 6, theme === "neon" ? linear(W / 2 - 170, 0, W / 2 + 170, 0, look.lamp) : linear(0, inner.y + 26, 0, inner.y + 38, look.lamp));

  // Plank
  const plank = { h: 62, y: inner.y + inner.h - 62 };
  c.fillStyle = linear(0, plank.y, 0, plank.y + plank.h, look.plank); c.fillRect(inner.x, plank.y, inner.w, plank.h);
  if (look.neon) { c.save(); c.shadowColor = "#00d4ff"; c.shadowBlur = 22; c.fillStyle = "#00d4ff"; c.fillRect(inner.x, plank.y - 2, inner.w, 4); c.restore(); }
  const plate = bookends.name.trim() || "The Collection";
  const plateFont = theme === "den" ? `italic 600 26px ${serif}` : `700 22px ${display}`;
  c.font = plateFont;
  const plateWidth = c.measureText(plate).width + 52;
  box(W / 2 - plateWidth / 2, plank.y + 12, plateWidth, 40, 5, linear(0, plank.y + 12, 0, plank.y + 52, look.plate));
  write(plate, W / 2, plank.y + 33, plateFont, look.plateInk);

  // Row: bookend, cases, bookend, standing on the plank and centred.
  const slot = 640, gap = 5, endW = 96, endH = 144;
  const thickness = cases.reduce((sum, entry) => sum + entry.info.thickness, 0);
  const unit = Math.min(88, (inner.w - 36 - 2 * endW - gap * (cases.length + 1)) / Math.max(1, thickness));
  let x = W / 2 - (thickness * unit + 2 * endW + gap * (cases.length + 1)) / 2;

  const drawEnd = (which: BookendDesign, at: number, mirrored: boolean) => {
    const [hi, mid, lo] = (mirrored && look.metalRight) || look.metal;
    c.save();
    c.translate(mirrored ? at + endW : at, plank.y - endH); c.scale((mirrored ? -1 : 1) * (endW / 80), endH / 120);
    if (look.neon) { c.shadowColor = mirrored ? "#00d4ff" : "#ff2bd6"; c.shadowBlur = 18; }
    c.fillStyle = linear(0, 0, 80, 42, [[0, hi], [0.45, mid], [1, lo]]);
    for (const path of bookendPaths(which)) c.fill(new Path2D(path), "evenodd");
    c.restore();
  };

  const drawTitle = (title: string, cx: number, start: number, end: number, w: number, colour: string, options: { upper?: boolean; weight?: number; shadow?: boolean; low?: boolean } = {}) => {
    const { upper = true, weight = 700 } = options;
    const lines = titleLines(title).map((line) => upper ? line.toUpperCase() : line);
    const room = end - start;
    let size = Math.min(44, (w * 0.6) / lines.length);
    c.save();
    c.font = `${weight} ${size}px ${spineFont}`;
    const longest = Math.max(...lines.map((line) => c.measureText(line).width));
    if (longest > room) size = Math.max(11, size * (room / longest));
    c.font = `${weight} ${size}px ${spineFont}`; c.fillStyle = colour; c.textBaseline = "middle"; c.textAlign = options.low ? "right" : "center";
    if (options.shadow) { c.shadowColor = "rgba(0, 0, 0, .8)"; c.shadowBlur = 8; }
    c.translate(cx, options.low ? end : (start + end) / 2); c.rotate(Math.PI / 2);
    // Rotated clockwise, the first line is the right-hand one.
    lines.forEach((line, index) => c.fillText(line, 0, (index - (lines.length - 1) / 2) * size * 1.06, room));
    c.restore();
  };

  const drawHeader = (info: CaseInfo, at: number, y: number, w: number, dark: boolean) => {
    const h = 58, cx = at + w / 2;
    if (info.shell === "criterion") {
      c.fillStyle = "#111"; c.beginPath(); c.arc(cx, y + 32, Math.min(21, w * 0.3), 0, Math.PI * 2); c.fill();
      if (!dark) { c.strokeStyle = "rgba(255, 255, 255, .35)"; c.lineWidth = 1.5; c.stroke(); }
      write("C", cx, y + 33, `400 24px ${display}`, "#fff", w);
      return h;
    }
    if (info.disc === "plain") return 0;
    if (!dark) {
      c.fillStyle = linear(0, y, 0, y + h, info.disc === "bluray" ? [[0, "#4a93ff"], [0.5, "#1b62e0"], [1, "#0f49b8"]] : [[0, "#2a2a2c"], [0.75, "#050505"], [1, "#050505"]]);
      c.fillRect(at, y, w, h);
      c.fillStyle = linear(0, y, 0, y + h / 2, [[0, "rgba(255, 255, 255, .26)"], [1, "rgba(255, 255, 255, .04)"]]); c.fillRect(at, y, w, h / 2);
    }
    const ink = dark ? "#111" : "#fff";
    const [main, sub] = { bluray: ["Blu-ray", "DISC"], uhd: ["4K", "ULTRA HD"], dvd: ["DVD", "VIDEO"], vhs: ["VHS", "TAPE"] }[info.disc];
    const mainFont = (size: number) => `${info.disc === "dvd" ? "italic " : ""}${info.disc === "bluray" ? 800 : 700} ${size}px ${info.disc === "bluray" ? display : spineFont}`;
    c.font = mainFont(27);
    write(main, cx, y + 24, mainFont(Math.min(info.disc === "bluray" ? 21 : 27, (27 * (w - 10)) / c.measureText(main).width)), ink, w);
    write(sub, cx, y + 45, `500 ${Math.min(11, w * 0.15)}px ${spineFont}`, ink, w - 6);
    return h;
  };

  const drawArt = (art: HTMLImageElement, at: number, y: number, w: number, h: number, fx: number, fy: number, zoom = 1) => {
    const scale = Math.max(w / art.naturalWidth, h / art.naturalHeight) * zoom;
    const sw = w / scale, sh = h / scale;
    c.drawImage(art, (art.naturalWidth - sw) * fx, (art.naturalHeight - sh) * fy, sw, sh, at, y, w, h);
  };

  drawEnd(bookends.left, x, false);
  x += endW + gap;
  for (const { book, info, art, colours, logo, darkLogo } of cases) {
    const w = info.thickness * unit, h = slot * info.ratio, y = plank.y - h, cx = x + w / 2;
    const dominant = colours?.dominant || fallbackColour(book.key);
    const deep = deepen(dominant, 0.17);
    c.save();
    c.shadowColor = theme === "gallery" ? "rgba(0, 0, 0, .25)" : "rgba(0, 0, 0, .6)"; c.shadowBlur = 12; c.shadowOffsetX = 4;
    box(x, y, w, h, [7, 7, 3, 3], "#0a0a0b");
    c.restore();
    c.save();
    c.beginPath(); c.roundRect(x, y, w, h, [7, 7, 3, 3]); c.clip();
    if (design === "archive") {
      c.fillStyle = linear(x, 0, x + w, 0, [[0, "#e6e3dc"], [0.3, "#f8f6f2"], [0.65, "#fbfaf7"], [1, "#e9e6df"]]); c.fillRect(x, y, w, h);
      write(book.catalogue ? String(book.catalogue).padStart(4, "0") : "—", cx, y + 30, `600 ${Math.min(21, w * 0.27)}px ${spineFont}`, "#121212", w - 6);
      c.fillStyle = "rgba(18, 18, 18, .5)"; c.fillRect(x + w * 0.15, y + 50, w * 0.7, 2);
      c.fillStyle = richen(dominant); c.fillRect(x, y + h - 66 - h * 0.1, w, h * 0.1);
      drawHeader(info, x, y + h - 62, w, true);
      drawTitle(book.title, cx, y + 70, y + h - 86 - h * 0.1, w, "#121212", { weight: 600 });
    } else if (design === "filmstrip") {
      c.fillStyle = linear(x, 0, x + w, 0, [[0, "#0d0d0e"], [0.4, "#1d1d1f"], [0.6, "#18181a"], [1, "#0e0e0f"]]); c.fillRect(x, y, w, h);
      const strip = slot * 0.22;
      c.fillStyle = linear(0, y + h - strip, 0, y + h, [[0, deep], [1, richen(dominant)]]); c.fillRect(x, y + h - strip, w, strip);
      if (art) drawArt(art, x, y + h - strip, w, strip, (colours?.focusX ?? 50) / 100, 0.25, 1.5);
      const head = drawHeader(info, x, y, w, false);
      drawTitle(book.title, cx, y + head + 16, y + h - strip - 16, w, "#fff");
    } else if (design === "original") {
      c.fillStyle = deep; c.fillRect(x, y, w, h);
      c.fillStyle = linear(x, 0, x + w, 0, [[0, "rgba(0, 0, 0, .2)"], [0.3, "rgba(0, 0, 0, 0)"], [0.7, "rgba(0, 0, 0, 0)"], [1, "rgba(0, 0, 0, .16)"]]); c.fillRect(x, y, w, h);
      const head = drawHeader(info, x, y, w, false);
      if (logo) {
        const scale = Math.min((h * 0.72) / logo.naturalWidth, (w * 0.74) / logo.naturalHeight);
        c.save(); c.translate(cx, y + h / 2 + 32); c.rotate(Math.PI / 2);
        c.drawImage(darkLogo ? whitened(logo) : logo, (-logo.naturalWidth * scale) / 2, (-logo.naturalHeight * scale) / 2, logo.naturalWidth * scale, logo.naturalHeight * scale); c.restore();
      } else drawTitle(book.title, cx, y + head + 20, y + h - 20, w, textOn(deep), { upper: false, weight: 600 });
    } else {
      c.fillStyle = deep; c.fillRect(x, y, w, h);
      if (art) drawArt(art, x, y, w, h, (colours?.focusX ?? 50) / 100, 0.3);
      c.fillStyle = linear(0, y, 0, y + h, art ? [[0, "rgba(0, 0, 0, .35)"], [0.14, "rgba(0, 0, 0, 0)"], [0.34, "rgba(0, 0, 0, 0)"], [0.58, "rgba(0, 0, 0, .55)"], [1, "rgba(0, 0, 0, .88)"]] : [[0, "rgba(255, 255, 255, .06)"], [1, "rgba(0, 0, 0, .35)"]]);
      c.fillRect(x, y, w, h);
      drawHeader(info, x, y, w, false);
      drawTitle(book.title, cx, y + h * 0.37, y + h * 0.95, w, "#fff", { shadow: true, low: true });
    }
    c.fillStyle = linear(x, 0, x + w, 0, [[0, "rgba(255, 255, 255, .16)"], [0.09, "rgba(255, 255, 255, .05)"], [0.22, "rgba(255, 255, 255, 0)"], [0.78, "rgba(0, 0, 0, 0)"], [1, "rgba(0, 0, 0, .28)"]]);
    c.fillRect(x, y, w, h);
    c.restore();
    x += w + gap;
  }
  drawEnd(bookends.right, x, true);

  write("shelf", W / 2, H - 92, `800 40px ${display}`, look.ink);
  write("Long live physical media.", W / 2, H - 50, `500 24px ${display}`, look.soft);
  return new Promise((done, fail) => canvas.toBlob((blob) => blob ? done(blob) : fail(new Error("No image")), "image/png"));
}
