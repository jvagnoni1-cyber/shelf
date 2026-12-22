"use client";

import { ArrowLeft, CalendarClock, ExternalLink, Newspaper, Percent, RefreshCw } from "lucide-react";
import { useMemo, useState } from "react";
import { ago, itemMatches, matchFilm, money, preorderTitle, type FilmIndex, type NewsFilter, type NewsItem, type NewsPayload, type Sale } from "../lib/news";

// News & sales: label announcements, new editions, what is out this week and
// what the label stores have on sale. Every card links to its source.

const FILTERS: { id: NewsFilter; name: string }[] = [
  { id: "all", name: "All" },
  { id: "foryou", name: "For you" },
  { id: "sales", name: "Sales" },
  { id: "announcements", name: "Label announcements" },
  { id: "4k", name: "4K & anniversaries" },
  { id: "editions", name: "New editions" },
  { id: "out", name: "Out this week" },
  { id: "preorders", name: "Pre-orders" },
];

const KIND_NAME: Record<NewsItem["kind"], string> = { announcement: "Announcement", release: "New edition", offer: "Offer", news: "News" };

function Mine({ status }: { status?: "owned" | "wanted" }) {
  if (!status) return null;
  return <span className={`news-mine ${status}`}>{status === "owned" ? "In your collection" : "On your wantlist"}</span>;
}

export function NewsCard({ item, mine }: { item: NewsItem; mine?: "owned" | "wanted" }) {
  const outNow = item.tags.includes("Out now");
  return (
    <li className={`news-card kind-${item.kind}`}>
      <a href={item.url} target="_blank" rel="noopener noreferrer">
        <span className="news-meta">
          <span className="news-kind">{outNow ? "Out now" : KIND_NAME[item.kind]}</span>
          {item.label && <span className="news-label">{item.label}</span>}
          <span className="news-date">{ago(item.date)}</span>
        </span>
        <strong className="news-title">{item.title}</strong>
        {item.summary && <span className="news-summary">{item.summary}</span>}
        <span className="news-foot">
          <Mine status={mine} />
          {item.tags.filter((tag) => tag !== "Out now").map((tag) => <span key={tag} className="news-tag">{tag}</span>)}
          <span className="news-source">{item.source}<ExternalLink aria-hidden="true" /><span className="sr-only"> (opens in a new tab)</span></span>
        </span>
      </a>
    </li>
  );
}

export function SaleCard({ sale, index }: { sale: Sale; index: FilmIndex }) {
  return (
    <li className="sale-card">
      <div className="sale-head">
        <span className="sale-off"><Percent aria-hidden="true" />Up to {sale.maxOff}% off</span>
        <strong>{sale.name}</strong>
        <span className="sale-store">{sale.store} · {sale.region} · {sale.count}{sale.more ? "+" : ""} titles</span>
      </div>
      <ul className="sale-products">
        {sale.products.map((product) => (
          <li key={product.url}>
            <a href={product.url} target="_blank" rel="noopener noreferrer">
              <span className="sale-product-title">{product.title}</span>
              <Mine status={matchFilm(product.title, index)} />
              <span className="sale-price"><s>{money(product.was, sale.currency)}</s> {money(product.price, sale.currency)}</span>
            </a>
          </li>
        ))}
      </ul>
      <a className="sale-all" href={sale.url} target="_blank" rel="noopener noreferrer">See the whole sale at {sale.store}<ExternalLink aria-hidden="true" /><span className="sr-only"> (opens in a new tab)</span></a>
    </li>
  );
}

export function NewsPage({ news, status, onRefresh, index, labels, onBack }: {
  news: NewsPayload | null;
  status: "idle" | "loading" | "error";
  onRefresh: () => void;
  index: FilmIndex;
  labels: Set<string>;
  onBack: () => void;
}) {
  const [filter, setFilter] = useState<NewsFilter>("all");
  const marked = useMemo(() => (news?.items ?? []).map((item) => ({ item, mine: matchFilm(item.title, index) })), [news, index]);
  const shown = marked.filter(({ item, mine }) => itemMatches(item, filter, mine, labels));
  const showSales = filter === "all" || filter === "sales" || filter === "foryou";
  const sales = (news?.sales ?? []).filter((sale) => filter !== "foryou" || sale.products.some((product) => matchFilm(product.title, index)));
  const preorders = (news?.preorders ?? []).filter((preorder) => filter !== "foryou" || matchFilm(preorder.title, index));
  const showPreorders = filter === "all" || filter === "preorders" || (filter === "foryou" && preorders.length > 0);

  return (
    <section className="news-page" aria-labelledby="news-title">
      <button type="button" className="detail-back-link" onClick={onBack}><ArrowLeft aria-hidden="true" /> Home</button>
      <header className="news-header">
        <div>
          <p className="eyebrow">Physical media</p>
          <h1 id="news-title">News &amp; sales</h1>
          <p>Label announcements, new 4K and anniversary editions, what&rsquo;s out this week, and what the label stores have on sale.</p>
        </div>
        <button type="button" className="news-refresh" onClick={onRefresh} disabled={status === "loading"}>
          <RefreshCw aria-hidden="true" className={status === "loading" ? "spin" : ""} /> {status === "loading" ? "Checking…" : "Refresh"}
        </button>
      </header>
      {news && <p className="news-updated" role="status">Updated {new Date(news.updated).toLocaleString("en-AU", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })}{status === "error" ? " · offline, showing the last news fetched" : ""}</p>}
      {!news && status === "error" && <p className="news-empty" role="alert">News could not be loaded. Check your connection and try again.</p>}
      {!news && status !== "error" && <p className="news-empty" role="status">Gathering the latest news…</p>}

      <div className="news-filters" role="group" aria-label="Show">
        {FILTERS.map((option) => <button key={option.id} type="button" aria-pressed={filter === option.id} onClick={() => setFilter(option.id)}>{option.name}</button>)}
      </div>

      {news && showSales && (sales.length > 0 || filter === "sales") && (
        <section className="news-block" aria-labelledby="news-sales">
          <h2 id="news-sales"><Percent aria-hidden="true" /> On sale now</h2>
          {sales.length ? <ul className="sale-list">{sales.map((sale) => <SaleCard key={sale.id} sale={sale} index={index} />)}</ul>
            : <p className="news-empty">No big markdowns at the label stores right now.</p>}
        </section>
      )}

      {news && filter !== "preorders" && (
        <section className="news-block" aria-labelledby="news-list-title">
          <h2 id="news-list-title" className={filter === "sales" ? "" : "sr-only"}>{filter === "sales" ? "Offers from the labels" : "Headlines"}</h2>
          {shown.length ? <ol className="news-list">{shown.map(({ item, mine }) => <NewsCard key={item.id} item={item} mine={mine} />)}</ol>
            : <p className="news-empty">{filter === "foryou" ? "Nothing about your films or labels yet. Headlines about films you own or want, and labels you collect, show up here." : "Nothing here right now."}</p>}
        </section>
      )}

      {news && showPreorders && (
        <section className="news-block" aria-labelledby="news-preorders">
          <h2 id="news-preorders"><CalendarClock aria-hidden="true" /> Up for pre-order</h2>
          {preorders.length ? <ul className="preorder-list">{preorders.map((preorder) => (
            <li key={preorder.url}>
              <a href={preorder.url} target="_blank" rel="noopener noreferrer">
                <span className="preorder-title">{preorderTitle(preorder)}</span>
                <Mine status={matchFilm(preorder.title, index)} />
                <span className="preorder-meta">{preorder.store} · {money(preorder.price, preorder.currency)}</span>
              </a>
            </li>
          ))}</ul> : <p className="news-empty">No pre-orders listed right now.</p>}
        </section>
      )}

      <p className="news-credit"><Newspaper aria-hidden="true" /> Headlines and release dates from Blu-ray.com and Eureka; sales and pre-orders from the Vinegar Syndrome and Via Vision &amp; Imprint stores. Every link opens the original site. Criterion and Arrow news arrives through Blu-ray.com.</p>
    </section>
  );
}

/** Home: the newest headlines worth a collector's attention, and the best sale. */
export function NewsTeaser({ news, status, index, onOpen }: { news: NewsPayload | null; status: "idle" | "loading" | "error"; index: FilmIndex; onOpen: () => void }) {
  const heading = <div className="home-section-heading"><div><p className="eyebrow">From the labels</p><h2 id="home-news-title">News &amp; sales</h2></div><button type="button" onClick={onOpen}>All news</button></div>;
  // The way in stays even before (or without) news.
  if (!news) return <section className="home-section news-teaser" aria-labelledby="home-news-title">{heading}<p className="news-empty" role="status">{status === "error" ? "News could not be loaded just now." : "Gathering the latest news…"}</p></section>;
  const picks = news.items
    .map((item) => ({ item, mine: matchFilm(item.title, index) }))
    .filter(({ item, mine }) => mine || item.kind === "announcement" || item.tags.includes("4K") || item.tags.includes("Anniversary"))
    .slice(0, 4);
  const sale = news.sales[0];
  if (!picks.length && !sale) return null;
  return (
    <section className="home-section news-teaser" aria-labelledby="home-news-title">
      {heading}
      {sale && <button type="button" className="news-teaser-sale" onClick={onOpen}><Percent aria-hidden="true" /><span><strong>{sale.store}: {sale.name}</strong> Up to {sale.maxOff}% off · {sale.count}{sale.more ? "+" : ""} titles</span></button>}
      <ol className="news-list compact">{picks.map(({ item, mine }) => <NewsCard key={item.id} item={item} mine={mine} />)}</ol>
    </section>
  );
}
