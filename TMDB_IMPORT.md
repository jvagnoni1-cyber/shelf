# Cast, crew and posters from TMDB

Shelf is self-contained: every poster ships inside the app under
`public/posters/`, and nothing loads from TMDB or any other site at run time.
Updating the data takes two steps, both run from the project folder.

## 1. Import cast, crew and poster lists

    TMDB_API_KEY=your_key node scripts/import-tmdb.mjs --limit 20   # test run
    TMDB_API_KEY=your_key node scripts/import-tmdb.mjs              # full run

- This writes `app/people-credits.json`: each film's TMDB match, cast, crew and
  its best-voted poster files.
- Films already imported are skipped. Use `--refresh` to re-fetch them.
- The script saves every 25 films, so you can stop a run and resume it later.
- Titles it could not match are written to `scripts/tmdb-unmatched.json`. For
  those, add the film key and its TMDB id to `scripts/tmdb-overrides.json`
  (the id is the number in the film's themoviedb.org address), then run the
  import again.
- Both a v3 API key and a v4 read access token (starts `eyJ`) work.

## 2. Bundle the posters

    node scripts/bundle-posters.mjs

- For each film this downloads a default poster plus up to 3 alternates as
  WebP into `public/posters/`. Posters that are already bundled are kept.
- It replaces external poster links in the library files with the local
  paths.
- It writes `data/credits.json` (all credits, kept in the repository) and splits
  it into 256 small files each in `public/data/films/` and `public/data/people/`
  (`scripts/credit-shards.mjs`). A film or person page loads only the one file
  it needs.
- Existing images are skipped, so you can re-run it safely.

Then run `npm run build` (or `npm run deploy`).

## 3. Add more films (films on disc only)

    TMDB_API_KEY=your_key node scripts/expand-library.mjs --limit 40          # test run
    TMDB_API_KEY=your_key node scripts/expand-library.mjs --min-votes 300     # full run

- Finds every TMDB film with at least `--min-votes` votes that is not in the
  library yet, and keeps it only if TMDB lists a physical (disc) release.
  Streaming-only films are left out.
- New films get one bundled poster (342px WebP), their cast and crew, and the
  disc formats named in TMDB's release notes (shown on the film page).
- Writes `app/film-expansion-3.json`, adds to `app/people-credits.json` and
  rebuilds the credit files. Responses are cached in `.tmdb-cache/`
  (git-ignored), so an interrupted run resumes quickly.
- To add a disc film the rules miss (too few votes, or TMDB lacks its disc
  release), put its TMDB id in `scripts/library-includes.json` and run the
  script again. Listed films skip the vote, disc and short-film checks and are
  never pruned.
- Cloudflare's free Workers plan allows 20,000 files per deployment; keep
  `public/posters` plus the other assets under that.

Behind a corporate or sandbox proxy, prefix both commands with
`NODE_USE_ENV_PROXY=1` (Node 22.21 or newer).

Keep the TMDB attribution shown on film pages; TMDB requires it. The TMDB
licence used here is for personal, non-commercial use.
