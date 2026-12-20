// Link to MoviePosterDB's search for a film, so the user can pick an
// alternate poster in their own browser and paste its image address into an
// edition's custom artwork field. MoviePosterDB has no free API and blocks
// automated requests, so Shelf never fetches from it directly.
// If MoviePosterDB changes its search address, update it here only.
export const MOVIEPOSTERDB_SEARCH = "https://www.movieposterdb.com/search";

export function moviePosterDbSearchUrl(title: string, year?: number) {
  const query = [title.trim(), year ? String(year) : ""].filter(Boolean).join(" ");
  return `${MOVIEPOSTERDB_SEARCH}?q=${encodeURIComponent(query)}`;
}
