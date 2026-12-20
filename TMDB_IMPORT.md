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
- It writes `public/data/credits.json`, which the app loads the first time a
  film or person page opens.
- Existing images are skipped, so you can re-run it safely.

Then run `npm run build` (or `npm run deploy`).

Behind a corporate or sandbox proxy, prefix both commands with
`NODE_USE_ENV_PROXY=1` (Node 22.21 or newer).

Keep the TMDB attribution shown on film pages; TMDB requires it. The TMDB
licence used here is for personal, non-commercial use.
