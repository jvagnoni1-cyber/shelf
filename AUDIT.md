# Shelf audit — 20 December 2026 (v12.9, follow-up in v12.10)

Covers the film data, code, performance, offline use, accessibility, security
and the build. **Fixed** items shipped in v12.9; **Fixed in 12.10** items are the
follow-up that closed the open findings.

## Data

| Check | Result |
| --- | --- |
| Films | 10,667 (2,248 original + 8,419 from TMDB) |
| Missing posters, external poster links, films without credits | None |
| Credit files placed in the wrong shard | None |
| Repeated films (same title and year) | None |
| Films still in cinemas, no disc yet (Avengers: Doomsday, Dune: Part Three, 6 more) | **Fixed**: removed; a film with no listed disc must be out 90+ days. Future imports re-check earlier ones. |
| One-off genre names (Science Fiction, Historical, Biography, Sports, Suspense) | **Fixed**: merged into Sci-Fi, History, Sport, Thriller |
| Unused poster files | **Fixed**: 17 removed |
| Known gap: TMDB's release data is incomplete, so some disc films are left out | **Fixed in 12.10**: `scripts/library-includes.json` lists TMDB ids that are always added. First use: three Criterion films under the 300-vote line (*Black Girl*, *The Hit*, *The Firemen's Ball*) |

## Code

| Finding | Status |
| --- | --- |
| Tapping an edition typed in by hand opened "That page is not in the library" | **Fixed**: the film page is built from your edition |
| Offline, a person page not seen before showed "Loading films…" forever | **Fixed**: it stops loading and shows what it has |
| Unused functions and imports | **Fixed**: removed |
| Lint: 8 places set React state inside effects (older code in page.tsx, the shelf and the install button) | **Fixed in 12.10**: page reset and spine colours are now worked out directly; the rest (reading saved data after loading, the install button) are needed and are marked with the reason. Lint: 0 problems |
| A film typed in by hand cannot go on the shelf | Checked in 12.10: it can (tested in the browser); the finding was wrong |

## Search

| Finding | Status |
| --- | --- |
| Results were A–Z only: "heat" listed *A Field in England* (director Ben Wheatley) before *Heat* | **Fixed**: exact titles first, then titles starting with the search, then the rest |
| Every keystroke re-processed and re-sorted all 10,000+ films (about 65 ms on a laptop, slower on phones) | **Fixed**: search data and sort orders are prepared once; typing stays responsive while results update |
| No way to find an actor from the Library | **Fixed**: matching people appear above results ("statham" shows Jason Statham · 47). The name list (21,000 people with 3+ films, about 180 KB) loads on the first letter typed |

## Performance

- Home: page loaded in about 0.1–0.3 s and largest paint about 0.15–0.35 s on the local test server.
- The app's main script is about 450 KB compressed because the whole library is in it. It is cached after the first visit. Loading the library as a separate file was looked at in 12.10 and left for now: nearly every screen needs the library at once (search, the wall, film and person pages), so it would save no data, only some start-up script parsing, and it would turn many instant lookups into waits. Revisit if start-up feels slow on phones.
- **Fixed**: posters, fonts and build files are now cached by the browser for a year (they are named by content, so they never go stale).
- File count is 17,096 (after the build), under Cloudflare's free-plan limit of 20,000.

## Offline and storage

- Pages already visited work offline (service worker checked). An unvisited person page shows directors only while offline.
- All data is in the browser's localStorage, which phones cap at about 5 MB. The collection is kept twice (main and recovery copies), and each uploaded cover is about 40–50 KB, so roughly 45–50 uploaded covers would fill it. The app warns and keeps the data if a save fails.
  - **Fixed**: the installed app now asks the phone to keep its storage permanently.
  - **Fixed in 12.10**: uploaded covers now live in IndexedDB, which has far more room; the saved collection keeps a short reference to each. Covers saved by older versions move over on first load. Backups still contain the images, and if IndexedDB is unavailable images are saved as before.

## Accessibility (axe-core)

- **Fixed**: the Settings button had no name for screen readers on phones (critical).
- **Fixed in 12.10**: spoken labels now start with the visible text ("Collect: add … to collection"), and poster buttons are named by hidden text. axe-core reports no issues on home, library, film, person and shelf pages.

## Security

| Finding | Status |
| --- | --- |
| Secrets in the repository or its history (TMDB key or token) | None found |
| React Server Components 19.2.6: unauthenticated remote code execution and denial-of-service advisories; this code runs on the Worker | **Fixed**: React 19.3.1, @vitejs/plugin-rsc 0.5.41, Next types 16.5.3 |
| No security headers | **Fixed**: no framing by other sites, no MIME sniffing, strict referrer, permissions locked down |
| Backup restore | Good: 20 MB limit, all-or-nothing, existing entries kept, poster paths restricted to the app's own files |
| npm advisories: image-size (vinext), zod (unused) | **Fixed in 12.10**: vinext 0.0.50 → 1.4.9; zod and @hookform/resolvers (unused) removed. `npm audit --omit=dev`: 0. Left: esbuild, sharp, undici, ws, fflate in build and local-preview tools only, never shipped |

## Checks run

- TypeScript: clean; lint: 0 problems
- Tests: 45 of 45 pass (12.10 adds image-store tests)
- Production build: passes
- Browser (12.10, built Worker running in wrangler): home, library search, film, person, shelf, offline, cover upload migration and backup, at 390 px and 1280 px
