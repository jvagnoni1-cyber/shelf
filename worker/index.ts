/** Cloudflare Worker entry point. Static files are served from the assets
 * binding (with headers from public/_headers); /api/logo serves film logos
 * (see logo.ts), /api/news gathers label news and sales (news.ts), /api/barcode
 * names the product behind a barcode (barcode.ts); everything else is rendered by vinext. Shelf keeps all
 * personal data in the visitor's browser. */
import handler from "vinext/server/app-router-entry";
import { handleLogo } from "./logo";
import { handleNews } from "./news";
import { handleBarcode } from "./barcode";

// Sent with every rendered page. Kept to rules that cannot break the app:
// no framing by other sites, no MIME sniffing, no referrer sent to other sites.
// The camera is allowed for Shelf itself only (barcode scanning).
const SECURITY_HEADERS: Record<string, string> = {
  "Content-Security-Policy": "frame-ancestors 'none'; base-uri 'self'; object-src 'none'",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "Permissions-Policy": "camera=(self), microphone=(), geolocation=(), interest-cohort=()",
};

type Env = Parameters<typeof handler.fetch>[1];
type Context = Parameters<typeof handler.fetch>[2];

const worker = {
  async fetch(request: Request, env?: Env, context?: Context) {
    const path = request.method === "GET" ? new URL(request.url).pathname : "";
    const waitUntil = (promise: Promise<unknown>) => (context as { waitUntil?: (p: Promise<unknown>) => void } | undefined)?.waitUntil?.(promise);
    const response = path === "/api/logo" ? await handleLogo(request, env as { TMDB_API_KEY?: string } | undefined, waitUntil)
      : path === "/api/news" ? await handleNews(request, waitUntil)
      : path === "/api/barcode" ? await handleBarcode(request, env as { EBAY_CLIENT_ID?: string; EBAY_CLIENT_SECRET?: string } | undefined, waitUntil)
      : await handler.fetch(request, env, context);
    // Redirects and "not modified" replies pass through untouched.
    if (response.status === 101 || response.status === 304) return response;
    const headers = new Headers(response.headers);
    for (const [name, value] of Object.entries(SECURITY_HEADERS)) if (!headers.has(name)) headers.set(name, value);
    return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
  },
};

export default worker;
