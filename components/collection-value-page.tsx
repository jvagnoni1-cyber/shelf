"use client";

import { Pencil } from "lucide-react";
import type { ReactNode } from "react";
import type { CollectionValue, ValueSource } from "@/lib/collection-value";
import type { DiscItem } from "@/lib/shelf-types";
import { DetailBack } from "./detail-shared";

const whole = new Intl.NumberFormat("en-AU", { style: "currency", currency: "AUD", maximumFractionDigits: 0 });
const exact = new Intl.NumberFormat("en-AU", { style: "currency", currency: "AUD" });

const SOURCE_LABEL: Record<ValueSource, string> = {
  yours: "Your value",
  paid: "Price paid",
  format: "Format average",
  average: "Collection average",
  none: "No price yet",
};
const SOURCE_ORDER: ValueSource[] = ["yours", "paid", "format", "average", "none"];
const TOP_COUNT = 12;

export function CollectionValuePage({ value, onBack, onEdit, renderCover }: {
  value: CollectionValue;
  onBack: () => void;
  onEdit: (item: DiscItem) => void;
  renderCover: (item: DiscItem) => ReactNode;
}) {
  const estimated = value.count - value.sources.yours;
  const hasNumbers = value.totalWorth > 0;

  return (
    <section className="value-page" aria-labelledby="value-title">
      <DetailBack onBack={onBack} />
      <header className="value-hero">
        <p className="eyebrow">Collection value</p>
        <h1 id="value-title">{hasNumbers ? whole.format(value.totalWorth) : "—"}</h1>
        <p className="value-hero-sub">
          {value.count ? `Estimated worth of your ${value.count} ${value.count === 1 ? "edition" : "editions"}.` : "Add editions to your collection to see what it is worth."}
          {value.change !== 0 && <span className={`value-change ${value.change > 0 ? "up" : "down"}`}>{value.change > 0 ? "▲" : "▼"} {whole.format(Math.abs(value.change))} on what you paid<span className="sr-only">, across {value.changeCount} editions you have valued</span></span>}
        </p>
      </header>

      <dl className="value-figures">
        <div><dt>You paid</dt><dd>{value.totalPaid ? whole.format(value.totalPaid) : "—"}</dd><dd className="value-figure-note">{value.pricedCount} of {value.count} with a price</dd></div>
        <div><dt>Avg paid</dt><dd>{value.averagePaid ? exact.format(value.averagePaid) : "—"}</dd><dd className="value-figure-note">per edition</dd></div>
        <div><dt>Avg worth</dt><dd>{hasNumbers ? exact.format(value.averageWorth) : "—"}</dd><dd className="value-figure-note">per edition</dd></div>
      </dl>

      {value.count > 0 && (
        <section className="value-card" aria-labelledby="value-basis">
          <h2 id="value-basis">How it is worked out</h2>
          <div className="value-bar" aria-hidden="true">
            {SOURCE_ORDER.filter((source) => value.sources[source]).map((source) => <span key={source} className={`value-bar-${source}`} style={{ flexGrow: value.sources[source] }} />)}
          </div>
          <ul className="value-legend">
            {SOURCE_ORDER.filter((source) => value.sources[source]).map((source) => <li key={source}><span className={`value-dot value-bar-${source}`} aria-hidden="true" />{SOURCE_LABEL[source]} <strong>{value.sources[source]}</strong></li>)}
          </ul>
          <p className="value-explain">
            {estimated
              ? `${estimated} ${estimated === 1 ? "edition is" : "editions are"} estimated: from the price you paid, or the average of your other editions in the same format. Tap an edition and set “Worth now” for a better figure.`
              : "Every edition uses the value you set."}
          </p>
        </section>
      )}

      {value.byFormat.length > 0 && hasNumbers && (
        <section className="value-card" aria-labelledby="value-formats">
          <h2 id="value-formats">By format</h2>
          <table className="value-table">
            <thead><tr><th scope="col">Format</th><th scope="col">Editions</th><th scope="col">Paid</th><th scope="col">Worth</th></tr></thead>
            <tbody>{value.byFormat.map((row) => <tr key={row.format}><th scope="row">{row.format}</th><td>{row.count}</td><td>{row.paid ? whole.format(row.paid) : "—"}</td><td>{whole.format(row.worth)}</td></tr>)}</tbody>
          </table>
        </section>
      )}

      {hasNumbers && (
        <section className="value-card" aria-labelledby="value-top">
          <h2 id="value-top">Most valuable</h2>
          <ol className="value-top">
            {value.items.slice(0, TOP_COUNT).map(({ item, worth, source }) => (
              <li key={item.id}>
                <button type="button" onClick={() => onEdit(item)}>
                  <span className="value-top-cover" aria-hidden="true">{renderCover(item)}</span>
                  <span className="value-top-text">
                    <strong>{item.title}</strong>
                    <span>{[item.year, item.label, item.format, item.edition].filter(Boolean).join(" · ")}</span>
                  </span>
                  <span className="value-top-worth">
                    <strong>{exact.format(worth)}</strong>
                    <span>{SOURCE_LABEL[source]}</span>
                  </span>
                  <Pencil className="value-top-edit" aria-hidden="true" />
                  <span className="sr-only">Edit {item.title}</span>
                </button>
              </li>
            ))}
          </ol>
        </section>
      )}

      <p className="value-note">Prices are in AUD and stay on this device. Market prices from sales are planned for a later version.</p>
    </section>
  );
}
