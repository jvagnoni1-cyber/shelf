# Shelf audit — 20 December 2026 (v12.9)

Covers the film data, code, performance, offline use, accessibility, security
and the build. Everything marked **Fixed** shipped in v12.9.

## Data

| Check | Result |
| --- | --- |
| Films | 10,664 (2,248 original + 8,416 from TMDB) |
| Missing posters, external poster links, films without credits | None |
| Credit files placed in the wrong shard | None |
| Repeated films (same title and year) | None |
| Films still in cinemas, no disc yet (Avengers: Doomsday, Dune: Part Three, 6 more) | **Fixed**: removed; a film with no listed disc must be out 90+ days. Future imports re-check earlier ones. |
| One-off genre names (Science Fiction, Historical, Biography, Sports, Suspense) | **Fixed**: merged into Sci-Fi, History, Sport, Thriller |
| Unused poster files | **Fixed**: 17 removed |
| Known gap | TMDB's release data is incomplete, so a few recent films that do have a disc may be missing. Add them to the library by hand or with an override. |

## Code

| Finding | Status |
| --- | --- |
| Tapping an edition typed in by hand opened "That page is not in the library" | **Fixed**: the film page is built from your edition |
| Offline, a person page not seen before showed "Loading films…" forever | **Fixed**: it stops loading and shows what it has |
| Unused functions and imports | **Fixed**: removed |
| Lint: 8 places set React state inside effects (older code in page.tsx, the shelf and the install button) | Open, low risk: works correctly; tidy when those areas next change |
| A film typed in by hand cannot go on the shelf (the shelf only shows library films) | Open, minor |

## Search

| Finding | Status |
| --- | --- |
| Results were A–Z only: "heat" listed *A Field in England* (director Ben Wheatley) before *Heat* | **Fixed**: exact titles first, then titles starting with the search, then the rest |
| Every keystroke re-processed and re-sorted all 10,000+ films (about 65 ms on a laptop, slower on phones) | **Fixed**: search data and sort orders are prepared once; typing stays responsive while results update |
| No way to find an actor from the Library | **Fixed**: matching people appear above results ("statham" shows Jason Statham · 47). The name list (21,000 people with 3+ films, about 180 KB) loads on the first letter typed |

## Performance

- Home: page loaded in about 0.1–0.3 s and largest paint about 0.15–0.35 s on the local test server.
- The app's main script is about 450 KB compressed because the whole library is in it. It is cached after the first visit. A future step is to load the library as a separate file.
- **Fixed**: posters, fonts and build files are now cached by the browser for a year (they are named by content, so they never go stale).
- File count is 17,078, under Cloudflare's free-plan limit of 20,000.

## Offline and storage

- Pages already visited work offline (service worker checked). An unvisited person page shows directors only while offline.
- All data is in the browser's localStorage, which phones cap at about 5 MB. The collection is kept twice (main and recovery copies), and each uploaded cover is about 40–50 KB, so roughly 45–50 uploaded covers would fill it. The app warns and keeps the data if a save fails.
  - **Fixed**: the installed app now asks the phone to keep its storage permanently.
  - Recommended: move uploaded images to IndexedDB (much more room). This fits with the friends and sync work.

## Accessibility (axe-core)

- **Fixed**: the Settings button had no name for screen readers on phones (critical).
- Open, minor: some buttons have a spoken label that differs from the visible text ("Collect" is read as "Add … to collection"). Screen readers still work.

## Security

| Finding | Status |
| --- | --- |
| Secrets in the repository or its history (TMDB key or token) | None found |
| React Server Components 19.2.6: unauthenticated remote code execution and denial-of-service advisories; this code runs on the Worker | **Fixed**: React 19.3.1, @vitejs/plugin-rsc 0.5.41, Next types 16.5.3 |
| No security headers | **Fixed**: no framing by other sites, no MIME sniffing, strict referrer, permissions locked down |
| Backup restore | Good: 20 MB limit, all-or-nothing, existing entries kept, poster paths restricted to the app's own files |
| Remaining npm advisories: image-size (vinext; needs a major vinext upgrade), sharp, undici, ws (build tools only), zod (installed but unused) | Not shipped in the app. Upgrade vinext when convenient |

## Checks run

- TypeScript: clean
- Tests: 40 of 40 pass
- Production build: passes
- Browser: home, library search, film, person, shelf and offline at 390 px and 1280 px
