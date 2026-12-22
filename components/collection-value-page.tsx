"use client";

import { conditionLabel } from "@/lib/conditions";
import { ArrowRight, Pencil, Wallet } from "lucide-react";
import type { ReactNode } from "react";
import type { CollectionValue, ValueSource } from "@/lib/collection-value";
import type { DiscItem } from "@/lib/shelf-types";
import { DetailBack } from "./detail-shared";

const whole = new Intl.NumberFormat("en-AU", { style: "currency", currency: "AUD", maximumFractionDigits: 0 });
const exact = new Intl.NumberFormat("en-AU", { style: "currency", currency: "AUD" });

const SOURCE_LABEL: Record<ValueSource, string> = {
  yours: "Your value",
  paid: "From price paid",
  similar: "Similar editions",
  format: "Format average",
  average: "Collection average",
  none: "No price yet",
};
const SOURCE_ORDER: ValueSource[] = ["yours", "paid", "similar", "format", "average", "none"];
const CONDITION_LABEL = { new: "New", used: "Second-hand", unknown: "Condition not set" } as const;
const range = (low: number, high: number, format: Intl.NumberFormat) => (Math.round(low) === Math.round(high) ? format.format(high) : `${format.format(low)}–${format.format(high)}`);
const TOP_COUNT = 12;

export function CollectionValuePage({ value, showSpending, onToggleSpending, onBack, onEdit, onInsurance, renderCover }: {
  value: CollectionValue;
  // Spending is private by default: the page leads with what the collection is worth.
  showSpending: boolean;
  onToggleSpending: () => void;
  onBack: () => void;
  onEdit: (item: DiscItem) => void;
  onInsurance: () => void;
  renderCover: (item: DiscItem) => ReactNode;
}) {
  const estimated = value.count - value.sources.yours;
  const hasNumbers = value.totalWorth > 0;
  const top = value.items[0];

  return (
    <section className="value-page" aria-labelledby="value-title">
      <DetailBack onBack={onBack} />
      <header className="value-hero">
        <p className="eyebrow">Collection value</p>
        <h1 id="value-title">{hasNumbers ? range(value.totalLow, value.totalHigh, whole) : "—"}</h1>
        <p className="value-hero-sub">
          {value.count ? `${hasNumbers ? `Best guess ${whole.format(value.totalWorth)} for` : "Add prices to value"} your ${value.count} ${value.count === 1 ? "edition" : "editions"}.` : "Add editions to your collection to see what it is worth."}
        </p>
      </header>

      <dl className="value-figures">
        <div><dt>Avg worth</dt><dd>{hasNumbers ? exact.format(value.averageWorth) : "—"}</dd><dd className="value-figure-note">per edition</dd></div>
        <div><dt>Top edition</dt><dd>{hasNumbers && top ? whole.format(top.worth) : "—"}</dd><dd className="value-figure-note">{hasNumbers && top ? top.item.title : "none yet"}</dd></div>
        <div><dt>Valued by you</dt><dd>{value.sources.yours}</dd><dd className="value-figure-note">of {value.count} {value.count === 1 ? "edition" : "editions"}</dd></div>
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
              ? `${estimated} ${estimated === 1 ? "edition is" : "editions are"} estimated, from their purchase price or from your editions of the same format and condition. Tap an edition and set “Worth now” for a better figure.`
              : "Every edition uses the value you set."}
          </p>
        </section>
      )}

      {value.byFormat.length > 0 && hasNumbers && (
        <section className="value-card" aria-labelledby="value-formats">
          <h2 id="value-formats">By format</h2>
          <table className="value-table">
            <thead><tr><th scope="col">Format</th><th scope="col">Editions</th>{showSpending && <th scope="col">Paid</th>}<th scope="col">Worth</th></tr></thead>
            <tbody>{value.byFormat.map((row) => <tr key={row.format}><th scope="row">{row.format}</th><td>{row.count}</td>{showSpending && <td>{row.paid ? whole.format(row.paid) : "—"}</td>}<td>{whole.format(row.worth)}</td></tr>)}</tbody>
          </table>
        </section>
      )}

      {hasNumbers && (
        <section className="value-card" aria-labelledby="value-top">
          <h2 id="value-top">Most valuable</h2>
          <ol className="value-top">
            {value.items.slice(0, TOP_COUNT).map(({ item, low, high, source }) => (
              <li key={item.id}>
                <button type="button" onClick={() => onEdit(item)}>
                  <span className="value-top-cover" aria-hidden="true">{renderCover(item)}</span>
                  <span className="value-top-text">
                    <strong>{item.title}</strong>
                    <span>{[item.year, item.label, item.format, conditionLabel(item), item.edition].filter(Boolean).join(" · ")}</span>
                  </span>
                  <span className="value-top-worth">
                    <strong>{Math.round(low) === Math.round(high) ? exact.format(high) : range(low, high, whole)}</strong>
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

      <section className="value-spending" aria-labelledby="value-spending-title">
        <div className="value-spending-head">
          <div><h2 id="value-spending-title"><Wallet aria-hidden="true" /> Spending</h2><p>Private, and hidden unless you choose to see it.</p></div>
          <button type="button" role="switch" aria-checked={showSpending} className="value-switch" onClick={onToggleSpending}><span className="value-switch-track" aria-hidden="true"><span /></span>Show what I&rsquo;ve spent</button>
        </div>
        {showSpending && <div className="value-spending-body">
          <dl className="value-figures">
            <div><dt>You paid</dt><dd>{value.totalPaid ? whole.format(value.totalPaid) : "—"}</dd><dd className="value-figure-note">{value.pricedCount} of {value.count} with a price</dd></div>
            <div><dt>Avg paid</dt><dd>{value.averagePaid ? exact.format(value.averagePaid) : "—"}</dd><dd className="value-figure-note">per edition</dd></div>
            <div><dt>Worth vs paid</dt><dd className={value.change > 0 ? "value-up" : value.change < 0 ? "value-down" : undefined}>{value.changeCount ? `${value.change >= 0 ? "+" : "−"}${whole.format(Math.abs(value.change))}` : "—"}</dd><dd className="value-figure-note">{value.changeCount ? `on ${value.changeCount} ${value.changeCount === 1 ? "edition" : "editions"} you valued` : "set “Worth now” to compare"}</dd></div>
          </dl>
          {value.byStore.some((row) => row.store !== "Not recorded") && (
            <section className="value-card" aria-labelledby="value-stores">
          <h2 id="value-stores">Where you buy</h2>
          <table className="value-table">
            <thead><tr><th scope="col">Store</th><th scope="col">Editions</th><th scope="col">Paid</th><th scope="col">Avg paid</th></tr></thead>
            <tbody>{value.byStore.map((row) => <tr key={row.store}><th scope="row">{row.store}</th><td>{row.count}</td><td>{row.paid ? whole.format(row.paid) : "—"}</td><td>{row.averagePaid ? exact.format(row.averagePaid) : "—"}</td></tr>)}</tbody>
          </table>
        </section>
      )}

      {value.byCondition.some((row) => row.condition !== "unknown") && (
            <section className="value-card" aria-labelledby="value-condition">
          <h2 id="value-condition">New and second-hand</h2>
          <ul className="value-conditions">
            {value.byCondition.map((row) => <li key={row.condition}><span>{CONDITION_LABEL[row.condition]}</span><strong>{row.averagePaid ? exact.format(row.averagePaid) : "—"}</strong><span>avg paid · {row.count} {row.count === 1 ? "edition" : "editions"}</span></li>)}
          </ul>
        </section>
      )}

        </div>}
      </section>

      {value.count > 0 && <button type="button" className="value-teaser" onClick={onInsurance}><span className="value-teaser-text"><span className="value-teaser-kicker">For your records</span><span className="account-teaser-title">Make an insurance list</span><span className="value-teaser-meta">Every edition with what you paid or say it&rsquo;s worth, to print or save.</span></span><ArrowRight aria-hidden="true" /></button>}

      <p className="value-note">Prices are in AUD and stay on this device. Automatic prices (from sales on other sites, or what other Shelf users paid) are planned for a later version.</p>
    </section>
  );
}
