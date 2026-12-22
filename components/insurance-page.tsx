"use client";

import { Download, Printer } from "lucide-react";
import { useMemo, useRef, useState } from "react";
import { conditionLabel } from "../lib/conditions";
import { dayText, today } from "../lib/copy-details";
import { usePhotos } from "../lib/copy-photos";
import { insuranceList } from "../lib/insurance";
import { countLabel, type DiscItem } from "../lib/shelf-types";
import { DetailBack } from "./detail-shared";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { NativeSelect, NativeSelectOption } from "./ui/native-select";

const money = new Intl.NumberFormat("en-AU", { style: "currency", currency: "AUD" });
// Goes with the list into the downloaded file, so it is kept here.
const PAPER = `
.insurance-doc { padding: 32px; background: #fff; color: #16161a; font: 13px/1.45 system-ui, -apple-system, "Segoe UI", sans-serif; }
.insurance-doc h2 { margin: 0 0 4px; color: #16161a; font: 700 24px/1.2 system-ui, sans-serif; }
.insurance-doc p { margin: 0 0 4px; color: #44444c; }
.insurance-doc .total { margin: 16px 0; color: #16161a; font-size: 17px; }
.insurance-doc table { width: 100%; border-collapse: collapse; }
.insurance-doc th, .insurance-doc td { padding: 8px 10px 8px 0; border-bottom: 1px solid #d5d5da; text-align: left; vertical-align: top; overflow-wrap: anywhere; }
.insurance-doc thead { display: table-header-group; }
.insurance-doc thead th { border-bottom: 2px solid #16161a; font-size: 11px; white-space: nowrap; }
.insurance-doc tbody th { font-weight: 600; }
.insurance-doc small { display: block; color: #55555e; font-size: 12px; font-weight: 400; }
.insurance-doc .num { padding-right: 0; text-align: right; white-space: nowrap; }
.insurance-doc tr { break-inside: avoid; }
.insurance-doc .shots { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 6px; }
.insurance-doc .shots img { width: 110px; height: 110px; border-radius: 4px; object-fit: cover; }
.insurance-doc .note { margin-top: 18px; font-size: 12px; }
@media print { .insurance-doc { padding: 0; } @page { margin: 14mm; } }
`;

// #/insurance: everything owned, with the owner's own figures, to print, save
// as a PDF or keep as a file.
export function InsurancePage({ items, name, onBack }: { items: DiscItem[]; name: string; onBack: () => void }) {
  const [owner, setOwner] = useState(name);
  const [order, setOrder] = useState<"title" | "value">("title");
  const hasPhotos = items.some((item) => item.status === "owned" && item.copy?.photos);
  const hasPlaces = items.some((item) => item.status === "owned" && item.copy?.place);
  const [photos, setPhotos] = useState(true);
  const [places, setPlaces] = useState(false);
  const sheet = useRef<HTMLDivElement>(null);
  const list = useMemo(() => insuranceList(items, order), [items, order]);
  const wanted = useMemo(() => photos ? list.rows.flatMap(({ item }) => item.copy?.photos ?? []) : [], [photos, list]);
  const loaded = usePhotos(wanted);
  const pictures = new Map(loaded.map((photo) => [photo.ref, photo.src]));
  const loading = wanted.length > 0 && !loaded.length;

  function download() {
    if (!sheet.current) return;
    const html = `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Collection list</title><style>body{margin:0}${PAPER}</style></head><body>${sheet.current.outerHTML}</body></html>`;
    const url = URL.createObjectURL(new Blob([html], { type: "text/html;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `shelf-insurance-list-${today()}.html`;
    document.body.appendChild(link); link.click(); link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return (
    <section className="insurance-page" aria-labelledby="insurance-title">
      <div className="insurance-tools">
        <DetailBack onBack={onBack} />
        <header><p className="eyebrow">Only you see this</p><h1 id="insurance-title">Insurance list</h1></header>
        <p className="people-empty">A record of what you own, for a claim or a contents policy. It&rsquo;s made on this device. Keep a copy somewhere other than home.</p>
        {list.missing > 0 && <p className="people-empty">{list.missing} of your {list.rows.length} editions {list.missing === 1 ? "has" : "have"} no price or value, so {list.missing === 1 ? "it’s" : "they’re"} listed but not in the total. Add &ldquo;Worth now&rdquo; or &ldquo;Price paid&rdquo; to include {list.missing === 1 ? "it" : "them"}.</p>}
        <div className="insurance-options">
          <div className="form-field"><Label htmlFor="insurance-owner">Owner&rsquo;s name</Label><Input id="insurance-owner" value={owner} maxLength={80} autoComplete="name" onChange={(event) => setOwner(event.target.value)} /></div>
          <div className="form-field"><Label htmlFor="insurance-order">Order</Label><NativeSelect id="insurance-order" value={order} onChange={(event) => setOrder(event.target.value as "title" | "value")}><NativeSelectOption value="title">Title A–Z</NativeSelectOption><NativeSelectOption value="value">Most valuable first</NativeSelectOption></NativeSelect></div>
          {hasPhotos && <label className="tonight-check"><input type="checkbox" checked={photos} onChange={(event) => setPhotos(event.target.checked)} /> Photos of my copies</label>}
          {hasPlaces && <label className="tonight-check"><input type="checkbox" checked={places} onChange={(event) => setPlaces(event.target.checked)} /> Where each one is kept</label>}
        </div>
        <div className="shared-actions"><Button type="button" disabled={!list.rows.length || loading} onClick={() => window.print()}><Printer aria-hidden="true" /> {loading ? "Loading photos…" : "Print or save as PDF"}</Button><Button type="button" variant="outline" disabled={!list.rows.length || loading} onClick={download}><Download aria-hidden="true" /> Download</Button></div>
      </div>
      <style>{PAPER}</style>
      {list.rows.length > 0 && <div className="insurance-scroll" tabIndex={0} role="region" aria-label="The list"><div className="insurance-doc" ref={sheet}>
        <h2>Film collection</h2>
        <p>{[owner.trim(), dayText(today())].filter(Boolean).join(" · ")}</p>
        <p className="total"><strong>{money.format(list.total)}</strong> for {list.valued} of {list.rows.length} {list.rows.length === 1 ? "edition" : "editions"}</p>
        <table>
          <thead><tr><th scope="col">Film</th><th scope="col">Edition</th><th scope="col">Condition</th><th scope="col">Bought</th><th scope="col" className="num">Paid</th><th scope="col" className="num">Value</th></tr></thead>
          <tbody>{list.rows.map(({ item, amount, basis }) => { const shots = (item.copy?.photos ?? []).flatMap((ref) => pictures.get(ref) ?? []); return <tr key={item.id}>
            <th scope="row">{item.title}{item.year ? ` (${item.year})` : ""}{places && item.copy?.place && <small>Kept: {item.copy.place}</small>}{item.copy?.films && <small>Includes {item.copy.films.map((film) => film.title).join(", ")}</small>}{shots.length > 0 && <span className="shots">{shots.map((src, index) => <img key={index} src={src} alt={`${item.title}, photo ${index + 1}`} />)}</span>}</th>
            <td>{[item.format, item.label, item.edition, item.packaging !== "Standard" && item.packaging, item.country, item.pressingYear, item.discCount && countLabel(item)].filter(Boolean).join(", ")}</td>
            <td>{conditionLabel(item) || "—"}</td>
            <td>{[item.date && dayText(item.date), item.source].filter(Boolean).join(", ") || "—"}</td>
            <td className="num">{item.price ? money.format(item.price) : "—"}</td>
            <td className="num">{amount === undefined ? "—" : money.format(amount)}{basis === "paid" && <small>price paid</small>}</td>
          </tr>; })}</tbody>
        </table>
        <p className="note">Amounts are in Australian dollars and were entered by the owner: their own value where they gave one, otherwise the price paid. This is not a professional valuation.{list.missing > 0 && ` ${list.missing} ${list.missing === 1 ? "edition has" : "editions have"} no amount and ${list.missing === 1 ? "is" : "are"} not in the total.`}</p>
      </div></div>}
    </section>
  );
}
