/** /api/logo?title=&year= : a film's transparent title logo from TMDB, served
 * from Shelf's own domain and cached at the edge, so the app never links to
 * another site. Needs the Worker secret TMDB_API_KEY (a v3 API key or a v4
 * read token). Without it, or without a logo, the reply is 404 and the spine
 * shows the title as text. /api/logo?status=1 says whether logos are on. */

type LogoEnv = { TMDB_API_KEY?: string };
type Logo = { file_path: string; iso_639_1: string | null; aspect_ratio: number; vote_average: number; width: number };
type Movie = { id: number; title: string; original_title?: string; release_date?: string; popularity?: number };

const TMDB = "https://api.themoviedb.org/3";
const MONTH = 30 * 24 * 3600;

function tmdbFetch(path: string, key: string) {
  const url = new URL(`${TMDB}${path}`);
  const headers: Record<string, string> = { accept: "application/json" };
  // A 32-character key is a v3 API key; anything longer is a v4 read token.
  if (/^[a-f0-9]{32}$/i.test(key)) url.searchParams.set("api_key", key);
  else headers.authorization = `Bearer ${key}`;
  return fetch(url, { headers, cf: { cacheTtl: MONTH, cacheEverything: true } } as RequestInit);
}

const simple = (text: string) => text.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/&/g, "and").replace(/[^a-z0-9]+/g, " ").trim();

/** Picks the film: the same title in the given year (or a year either side). */
export function pickMovie(results: Movie[], title: string, year?: number): Movie | undefined {
  const wanted = simple(title);
  const yearOf = (movie: Movie) => Number(movie.release_date?.slice(0, 4)) || 0;
  const close = results.filter((movie) => !year || !yearOf(movie) || Math.abs(yearOf(movie) - year) <= 1);
  return close.find((movie) => simple(movie.title) === wanted || simple(movie.original_title ?? "") === wanted)
    ?? (year ? close.find((movie) => yearOf(movie) === year) : undefined)
    ?? (close.length === 1 ? close[0] : undefined);
}

/** English or textless logos, wide ones first, PNG only (canvas-readable). */
export function pickLogo(logos: Logo[]): Logo | undefined {
  const usable = logos.filter((logo) => /\.png$/i.test(logo.file_path) && (logo.iso_639_1 === "en" || logo.iso_639_1 === null));
  // Spines are long and thin, so wide wordmarks read best; votes break ties.
  const score = (logo: Logo) => (logo.iso_639_1 === "en" ? 2 : 0) + (logo.aspect_ratio >= 3 ? 3 : logo.aspect_ratio >= 1.6 ? 2 : logo.aspect_ratio >= 1.1 ? 1 : 0) + logo.vote_average / 10;
  return usable.sort((a, b) => score(b) - score(a))[0];
}

function notFound(store = true) {
  return new Response("No logo", { status: 404, headers: { "Cache-Control": store ? `public, max-age=${7 * 24 * 3600}` : "no-store", "Content-Type": "text/plain" } });
}

export async function handleLogo(request: Request, env: LogoEnv | undefined, waitUntil: (promise: Promise<unknown>) => void): Promise<Response> {
  const url = new URL(request.url);
  const key = env?.TMDB_API_KEY?.trim();
  if (url.searchParams.has("status")) return Response.json({ configured: Boolean(key) }, { headers: { "Cache-Control": "no-store" } });
  if (!key) return notFound(false);
  const title = (url.searchParams.get("title") || "").slice(0, 200).trim();
  const year = Number(url.searchParams.get("year")) || undefined;
  if (!title) return notFound();

  const cacheKey = new Request(`${url.origin}/api/logo?title=${encodeURIComponent(simple(title))}&year=${year ?? ""}`);
  const edge = typeof caches !== "undefined" ? (caches as unknown as { default: Cache }).default : undefined;
  const hit = await edge?.match(cacheKey);
  if (hit) return hit;

  let response: Response;
  try {
    const search = async (withYear: boolean) => {
      const params = new URLSearchParams({ query: title, include_adult: "false" });
      if (withYear && year) params.set("year", String(year));
      const reply = await tmdbFetch(`/search/movie?${params}`, key);
      if (!reply.ok) throw new Error(`search ${reply.status}`);
      return ((await reply.json()) as { results?: Movie[] }).results ?? [];
    };
    const movie = pickMovie(await search(true), title, year) ?? (year ? pickMovie(await search(false), title, year) : undefined);
    if (!movie) response = notFound();
    else {
      const images = await tmdbFetch(`/movie/${movie.id}/images?include_image_language=en,null`, key);
      if (!images.ok) throw new Error(`images ${images.status}`);
      const logo = pickLogo(((await images.json()) as { logos?: Logo[] }).logos ?? []);
      if (!logo) response = notFound();
      else {
        const image = await fetch(`https://image.tmdb.org/t/p/w300${logo.file_path}`, { cf: { cacheTtl: MONTH, cacheEverything: true } } as RequestInit);
        if (!image.ok) throw new Error(`image ${image.status}`);
        response = new Response(image.body, { headers: { "Content-Type": "image/png", "Cache-Control": `public, max-age=${MONTH}, immutable`, "X-Content-Type-Options": "nosniff" } });
      }
    }
  } catch (error) {
    // TMDB is busy or the key is wrong: try again later, remember nothing.
    console.warn("logo lookup failed", error instanceof Error ? error.message : error);
    return new Response("Logo lookup failed", { status: 503, headers: { "Cache-Control": "no-store" } });
  }
  if (edge) waitUntil(edge.put(cacheKey, response.clone()));
  return response;
}
