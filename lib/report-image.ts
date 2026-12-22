// The report as one tall picture to share (1080 × 1920, a phone story).
import { FORMAT_COLOURS, OTHER_COLOUR, leader, packBubbles, type Bubble, type CollectionReport } from "./collection-report";

const W = 1080, H = 1920, M = 84;
const INK = "#eef4f1", SOFT = "#b3cbc6", BRASS = "#f3cf5b", PANEL = "#1d4445";

function load(src: string) {
  return new Promise<HTMLImageElement | null>((done) => {
    const image = new Image();
    image.onload = () => done(image);
    image.onerror = () => done(null);
    image.src = src;
  });
}

export async function reportImage(report: CollectionReport, name: string, faces: Record<string, string>): Promise<Blob> {
  await document.fonts?.ready;
  const canvas = document.createElement("canvas");
  canvas.width = W; canvas.height = H;
  const c = canvas.getContext("2d");
  if (!c) throw new Error("No canvas");
  const family = getComputedStyle(document.body).fontFamily || "sans-serif";
  const display = getComputedStyle(document.documentElement).getPropertyValue("--display").trim() || family;
  const text = (value: string, x: number, y: number, size: number, { weight = 700, colour = INK, align = "left" as CanvasTextAlign, max = W - 2 * M } = {}) => {
    c.font = weight >= 800 ? `700 ${Math.round(size * 1.12)}px ${display}` : `${weight} ${size}px ${family}`; c.fillStyle = colour; c.textAlign = align;
    let shown = value;
    while (shown.length > 1 && c.measureText(shown === value ? shown : `${shown}…`).width > max) shown = shown.slice(0, -1).trimEnd();
    c.fillText(shown === value ? shown : `${shown}…`, x, y);
  };
  const box = (x: number, y: number, w: number, h: number, r: number | number[], colour: string) => { c.fillStyle = colour; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); };

  c.fillStyle = "#123233"; c.fillRect(0, 0, W, H);
  text("shelf", M, 128, 44, { weight: 800 });
  text("Long live physical media.", W - M, 128, 28, { weight: 500, colour: SOFT, align: "right" });
  text(name, M, 262, 84, { weight: 800 });
  text("Collector’s report", M, 320, 40, { weight: 500, colour: BRASS });

  const stats = [[report.editions, report.editions === 1 ? "edition" : "editions"], [report.films, report.films === 1 ? "film" : "films"], [report.directorCount, report.directorCount === 1 ? "director" : "directors"]] as const;
  stats.forEach(([value, label], index) => {
    const x = M + index * 312;
    text(value.toLocaleString("en-AU"), x, 456, 92, { weight: 800, max: 290 });
    text(label, x, 502, 30, { weight: 500, colour: SOFT });
  });

  // Formats
  let y = 588;
  const room = W - 2 * M - 6 * (report.formats.length - 1);
  // Slivers get a visible minimum, taken from the rest in proportion.
  const widths = report.formats.map((row) => Math.max(14, (row.count / Math.max(1, report.editions)) * room));
  const fit = room / Math.max(1, widths.reduce((sum, width) => sum + width, 0));
  let x = M;
  report.formats.forEach((row, index) => { box(x, y, widths[index] * fit, 52, 10, FORMAT_COLOURS[row.name] ?? OTHER_COLOUR); x += widths[index] * fit + 6; });
  y += 100; x = M;
  for (const row of report.formats) {
    c.font = `600 30px ${family}`;
    const label = `${row.name} ${row.count}`;
    const width = c.measureText(label).width + 66;
    if (x + width - 40 > W - M) { x = M; y += 46; }
    box(x, y - 20, 20, 20, 5, FORMAT_COLOURS[row.name] ?? OTHER_COLOUR);
    text(label, x + 32, y, 30, { weight: 600 });
    x += width;
  }

  // Directors
  y += 84;
  const people = report.directors.slice(0, 4);
  const portraits = await Promise.all(people.map((person) => faces[person.key] ? load(faces[person.key]) : null));
  const slot = (W - 2 * M) / 4;
  people.forEach((person, index) => {
    const cx = M + slot * index + slot / 2, r = 92;
    c.save(); c.beginPath(); c.arc(cx, y + r, r, 0, Math.PI * 2); c.clip();
    c.fillStyle = PANEL; c.fillRect(cx - r, y, r * 2, r * 2);
    const portrait = portraits[index];
    if (portrait) c.drawImage(portrait, cx - r, y, r * 2, r * 2);
    else text(person.name.split(/\s+/).map((word) => word[0]).slice(0, 2).join(""), cx, y + r + 22, 60, { align: "center", colour: SOFT });
    c.restore();
    // Long names take two lines, broken before the surname.
    c.font = `600 27px ${family}`;
    const cut = person.name.indexOf(" ", person.name.length / 3);
    const lines = c.measureText(person.name).width > slot - 14 && cut > 0 ? [person.name.slice(0, cut), person.name.slice(cut + 1)] : [person.name];
    lines.forEach((line, at) => text(line, cx, y + 2 * r + 46 + at * 32, 27, { weight: 600, align: "center", max: slot - 14 }));
    text(`${person.count} ${person.count === 1 ? "film" : "films"}`, cx, y + 2 * r + 50 + lines.length * 32, 26, { weight: 500, colour: SOFT, align: "center" });
  });
  if (people.length) y += 345;

  // Genres fill what is left above the decades.
  const decadesTop = H - 370;
  const available = decadesTop - y - 40;
  const topGenre = leader(report.genres);
  const nameSize = (bubble: Bubble) => [32, 27, 23].find((size) => { c.font = `600 ${size}px ${family}`; return c.measureText(bubble.name).width < bubble.r * 1.74 && bubble.r > size * 1.7; });
  // As many genres as can carry their own name, as large as the space allows.
  let packed = { bubbles: [] as Bubble[], height: 0 };
  for (let count = Math.min(7, report.genres.length); count > 0; count--) {
    for (let radius = 210; radius > 60; radius -= 6) {
      packed = packBubbles(report.genres.slice(0, count), W - 2 * M, radius, 8, 2.6);
      if (packed.height <= available) break;
    }
    if (packed.bubbles.every(nameSize)) break;
  }
  const offset = y + Math.max(0, (available - packed.height) / 2);
  for (const bubble of packed.bubbles) {
    const bx = M + bubble.x, by = offset + bubble.y, size = nameSize(bubble) ?? 23;
    const leads = bubble.name === topGenre;
    c.beginPath(); c.arc(bx, by, bubble.r, 0, Math.PI * 2);
    c.fillStyle = leads ? BRASS : "#0e2829"; c.fill();
    const colour = leads ? "#17201c" : INK;
    text(bubble.name, bx, by - 2, size, { weight: 600, align: "center", colour });
    text(String(bubble.count), bx, by + size * 1.3, size * 1.35, { weight: 800, align: "center", colour });
  }

  // Decades
  const tallest = Math.max(1, ...report.decades.map((row) => row.count));
  const step = (W - 2 * M) / Math.max(1, report.decades.length);
  const base = H - 130;
  const bar = Math.min(56, step - 8);
  c.fillStyle = "#d9b98a"; c.fillRect(M, base, W - 2 * M, 2);
  report.decades.forEach((row, index) => {
    const cx = M + step * index + step / 2, height = (row.count / tallest) * 170;
    if (row.count) { box(cx - bar / 2, base - height, bar, height, [8, 8, 0, 0], BRASS); text(String(row.count), cx, base - height - 12, 26, { align: "center" }); }
    text(String(row.decade), cx, base + 40, Math.min(26, step * 0.38), { weight: 500, colour: SOFT, align: "center" });
  });

  return new Promise((done, fail) => canvas.toBlob((blob) => blob ? done(blob) : fail(new Error("No image")), "image/png"));
}
