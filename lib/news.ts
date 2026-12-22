"use client";

import { useCallback, useEffect, useState } from "react";
import type { NewsPayload, Preorder } from "../worker/news";
import { mergeUpcoming, type Upcoming } from "./upcoming";

export type { NewsItem, NewsPayload, Preorder, Sale } from "../worker/news";
export { collectsLabel, filmOfHeadline, itemMatches, matchFilm, type FilmIndex, type NewsFilter } from "./news-match";

// The last news fetched is kept so the page opens at once and works offline.
const NEWS_KEY = "disc-archive:news:v1";
// Discs seen in earlier news: a release is announced months ahead, long before
// it drops out of the feed.
const UPCOMING_KEY = "disc-archive:upcoming:v1";
const FRESH_FOR = 15 * 60 * 1000;

function stored(): NewsPayload | null {
  try {
    const value = JSON.parse(localStorage.getItem(NEWS_KEY) || "null");
    return value && Array.isArray(value.items) && Array.isArray(value.sales) ? value as NewsPayload : null;
  } catch {
    return null;
  }
}

function rememberUpcoming(fresh: Upcoming[]): Upcoming[] {
  let known: Upcoming[] = [];
  try {
    const value = JSON.parse(localStorage.getItem(UPCOMING_KEY) || "[]");
    if (Array.isArray(value)) known = value;
  } catch { /* Start again from the news. */ }
  const now = new Date();
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  const merged = mergeUpcoming([fresh, known], today);
  try { localStorage.setItem(UPCOMING_KEY, JSON.stringify(merged)); } catch { /* The copy is optional. */ }
  return merged;
}

export function useNews(active: boolean) {
  const [data, setData] = useState<NewsPayload | null>(null);
  const [upcoming, setUpcoming] = useState<Upcoming[] | null>(null);
  const [status, setStatus] = useState<"idle" | "loading" | "error">("idle");
  const load = useCallback(async (force = false) => {
    const cached = stored();
    if (cached) setData(cached);
    // A copy saved before Coming soon existed has no dates, so it is fetched again.
    const known = rememberUpcoming(cached?.upcoming ?? []);
    if (known.length || cached?.upcoming) setUpcoming(known);
    if (!force && cached?.upcoming && Date.now() - Date.parse(cached.updated) < FRESH_FOR) return;
    setStatus("loading");
    try {
      const response = await fetch("/api/news", { cache: force ? "reload" : "default" });
      if (!response.ok) throw new Error(String(response.status));
      const payload = await response.json() as NewsPayload;
      setData(payload);
      setUpcoming(rememberUpcoming(payload.upcoming ?? []));
      setStatus("idle");
      try { localStorage.setItem(NEWS_KEY, JSON.stringify(payload)); } catch { /* The copy is optional. */ }
    } catch {
      setStatus("error");
    }
  }, []);
  useEffect(() => {
    if (!active) return;
    let live = true;
    // Loaded after the first paint, never at start-up for other pages.
    const timer = setTimeout(() => { if (live) void load(); }, 0);
    return () => { live = false; clearTimeout(timer); };
  }, [active, load]);
  return { data, upcoming, status, refresh: () => load(true) };
}

export function preorderTitle(preorder: Preorder) {
  return preorder.title.replace(/\s+/g, " ").trim();
}

export function money(amount: number, currency: string) {
  const value = amount.toFixed(amount % 1 ? 2 : 0);
  if (currency === "AUD") return `$${value}`;
  if (currency === "USD") return `US$${value}`;
  if (currency === "GBP") return `£${value}`;
  return `${currency} ${value}`;
}

export function ago(iso: string, now = Date.now()) {
  const time = Date.parse(iso);
  if (!Number.isFinite(time)) return "";
  const days = Math.floor((now - time) / 86400000);
  if (days <= 0) return "Today";
  if (days === 1) return "Yesterday";
  if (days < 7) return `${days} days ago`;
  return new Date(time).toLocaleDateString("en-AU", { day: "numeric", month: "short" });
}
