# Shelf app — Claude handoff

> **Hosting changed (v10.1).** Shelf now deploys to the owner's own Cloudflare
> account with `npm run deploy` (see `README.md`). All ChatGPT Sites wiring was
> removed. The notes below about Sites versions and the chatgpt.site address
> describe the previous host only.

Snapshot date: 19 December 2026 (Australia/Perth)

Live site: https://jordans-disc-archive.bagoosey90.chatgpt.site

This folder is the complete source snapshot for the currently published Shelf app. It excludes generated dependencies, build output, local tooling state and Git history. The production site is ChatGPT Sites project `appgprj_6a9d21a393088191b0460171b6e45a7b`, published as version 7 from source commit `7f9a31f8603443ef83cd624273c5159e08c74065`.

## Current product

Shelf is a mobile-friendly PWA for tracking physical DVD, Blu-ray, 4K UHD and box-set editions. The reference library currently contains 2,266 unique films.

The current release adds:

- A Home/profile page with collection statistics, Top Four and recent additions.
- Personal half-star ratings from 0.5 to 5.
- Personal average rating and rated-film count.
- A Top Four heart toggle, limited to four films.
- Rating and Top Four data in backups and collection CSV exports.
- 100 additional verified, non-duplicate films in `app/film-expansion-2.json`.
- A darker editorial redesign with serif display type, flatter controls and a mobile bottom navigation bar.
- A bumped service-worker cache so installed PWAs receive the update.

`I Heart Huckabees` and `Pan's Labyrinth` were already present before the new expansion.

## Architecture

- React 19 + TypeScript
- vinext / Vite targeting Cloudflare Workers
- Local shadcn-style UI components under `components/ui`
- lucide-react icons
- PWA manifest and service worker under `public`
- No server database, user accounts or API backend yet

Important files:

- `app/page.tsx` — UI, state, search, filters, editor, backups, ratings and Top Four.
- `app/globals.css` — styling and responsive behaviour.
- `app/film-library.ts` — base catalogue, deduplication and poster mapping.
- `app/film-expansion.json` — previous 400-film expansion.
- `app/film-expansion-2.json` — newest 100-film expansion.
- `app/additional-covers.json` and `public/posters/` — bundled poster mappings and images.
- `components/install-app-button.tsx` — PWA install/update control.
- `public/sw.js` — app-shell caching; it never clears user collection data.
- `wrangler.jsonc` — Cloudflare Workers deployment configuration.
- `public/data/films/<shard>.json` and `public/data/people/<shard>.json` — cast, crew and alternate posters in 256 shards each, loaded per page (`lib/people.ts`, `lib/credit-shards.ts`). Source: `data/credits.json`.
- `scripts/import-tmdb.mjs`, `scripts/bundle-posters.mjs` — data refresh (see TMDB_IMPORT.md).

## Data model

Personal data is local to each browser/device using `localStorage`. Different visitors therefore have separate collections, ratings and Top Four choices. Nothing is shared between users or sent to a backend.

Storage keys:

- `disc-archive:items:v1` — owned and wanted physical editions.
- `disc-archive:view:v1` — grid/list preference.
- `disc-archive:covers:v2` — old artwork lookup cache; no longer read or written (v12).
- `disc-archive:ratings:v1` — film-key-to-rating map.
- `disc-archive:top-four:v1` — up to four normalized film keys.
- `disc-archive:poster-choice:v1` — film key to chosen bundled poster path (v12).
- `disc-archive:shelf:v1` — up to ten film keys on the Home shelf (v12.5). Seeded from `top-four:v1` once; the first four are still written back to `top-four:v1`.

Backup format version 2 contains `items`, `ratings`, `topFour` and, since v12, an optional `posterChoices`. Restore remains compatible with version 1 backups. Preserve the original collection key so app updates do not erase existing collections.

## Run locally

Requires Node.js 22.13 or newer.

```bash
npm install
npm run dev
```

Production check:

```bash
npm run build
```

Preview the built Worker with `npm start` (wrangler, port 8787). Since vinext 1.4, `vinext start` cannot run this Cloudflare build in Node. `npm run lint` reports 0 problems.

## Artwork

All artwork is self-contained (v12). `CoverImage` in `app/page.tsx` resolves in this order: an uploaded image (data URL on the edition), the user's chosen alternate, the edition's bundled `/posters/…` path, then the library poster for that film key. External image URLs are ignored and nothing is fetched from other sites. Missing artwork falls back to a designed title placeholder.

Do not replace posters with person/director images. Future poster matching should require portrait poster-like dimensions and store alternate variants against the normalized film key.

## Suggested next phases

1. Community ratings require authentication and a backend. A sensible schema is `users`, `film_ratings(user_id, film_key, rating, updated_at)` and a cached aggregate per film. Keep local ratings as an offline-first personal value.
2. Done in v12: alternate posters (up to 3 per film) are bundled and picked on the film page.
3. Add public profile identity only when authentication exists. The current Home page intentionally represents local data only.
4. Add further catalogue batches as separate JSON expansion files and retain the `referenceIdentity` deduplication pass.
5. Consolidate director spelling variants where safe so the director filter remains tidy.

## Verified release details

- Published Sites version: 7
- Source commit: `7f9a31f8603443ef83cd624273c5159e08c74065`
- Indexed films: 2,266
- New expansion: 100 films
- Production build: passed
- Browser QA: search, 4.5-star rating, Top Four, adding an edition, Home statistics, recent additions and reload persistence all passed


## v10 changes (20 December 2026)

- Card-catalogue styling: italic serif display headings (page titles, section headings, editor and dialog titles). Detail-page section labels are now italic serif headings with a hairline rule.
- Accession numbers under covers (`Accession` in `components/detail-shared.tsx`). Owned editions show `Acc. No.`, their order of joining the collection, replacing the old `#n` badge on the cover. Other films show `Cat. No.`, their 1-based position in `FILM_LIBRARY` (`catalogueNumber()` in `lib/people.ts`). Expansions are appended, so these numbers stay stable.
- The mobile bottom-nav Add control is an outlined icon with a label, no longer a red square.
- On film and person pages, the Film Library tab and the Library nav item are highlighted. Choosing any tab from a detail page, including Film Library, leaves the page.
- Fixed the `storedRatings` type error in `app/page.tsx`. The service-worker test now reads the live cache name and expects every older `shelf-app-` cache to be removed.
- Service-worker cache bumped to `shelf-app-2026-12-20-catalogue`. Storage keys and backup format v2 are unchanged.

## v10.1 hosting change

- Added `wrangler.jsonc` (Worker name `shelf`). `vite.config.ts` reads it through the Cloudflare plugin.
- Scripts are now plain: `dev`, `build`, `start`, `deploy`, `test` and `lint`. They no longer need Linux-only `timeout` or `flock`.
- Removed: `.openai/`, `build/sites-vite-plugin.ts`, `app/chatgpt-auth.ts`, the Sites install, build and env scripts, `.npmrc`, the unused D1 and Drizzle starter files (`db/`, `drizzle/`, `drizzle.config.ts`, `examples/`), the image-optimizer route in `worker/index.ts` (nothing used it), and `metadataBase` in `app/layout.tsx`.
- `drizzle-orm` and `drizzle-kit` are still in `package.json` but nothing imports them. You can remove them later with `npm uninstall`.

## v11 dark theme (20 December 2026)

- Shelf now has a dark look: near-black surfaces, rounded cards and posters, bold sans headings, pill buttons, and one marquee-amber accent (`--signal`). It replaces the paper and italic-serif styling from v10. All colours are tokens at the top of `app/globals.css`. The layout overrides are in the "Dark theme layout (v11)" block at the end of that file.
- `--ink` is still the main text colour and `--paper` the raised surface. Their values are inverted, so existing "ink on paper" rules still work. Warnings use `--danger`.
- Home has a dimmed, tilted poster wall behind the headline (`heroWall` in `app/page.tsx`). It uses Top Four and recent films that have artwork, and only appears once three or more have it.
- Top Four posters show a numbered rank badge. Accession and catalogue numbers stay under the covers.
- Theme colour, manifest colours and the service-worker cache (`shelf-app-2026-12-20-dark`) were updated.
- MoviePosterDB: a "Find posters on MoviePosterDB" link in the edition editor and an "Alternate posters" link on film pages open its search in a new tab (`lib/poster-search.ts`). The user picks a poster and pastes its image address into the custom artwork field. Shelf never fetches from MoviePosterDB: it has no free API and blocks automated requests. API-based lookup is pending the owner's API details.

## v12 self-contained posters (20 December 2026)

- Every poster is a WebP file in `public/posters/`, downloaded from TMDB at build-data time by `scripts/bundle-posters.mjs`: a 500px default plus up to three 342px alternates per film. The library JSON files point only at local paths.
- The Wikipedia/Wikimedia cover lookup and the `covers:v2` cache are removed.
- Film pages have a Posters picker (Default / Alt 1–3). The choice is stored in `disc-archive:poster-choice:v1` and included in backups.
- The edition editor replaces the image-address field with an image upload. Uploads are resized to 400px wide and stored on the edition as a data URL.
- Cast and crew moved out of the JS bundle into `public/data/credits.json`, which is fetched on the first film or person page and cached by the service worker (network-first).
- Service worker cache: `shelf-app-2026-12-20-posters`.

## v12.1–12.5 (December 2026)

- 12.2: install dialog gives steps for the browser in use (`lib/install-guide.ts`).
- 12.3: alternate posters skip look-alikes (fingerprint plus crops in `scripts/bundle-posters.mjs`).
- 12.4: person pages list each film once with all roles; eight films listed twice are merged via `FILM_KEY_ALIASES` in `lib/film-keys.ts` (saved data under the old keys is carried over on load and restore).
- 12.5: Home shows a display shelf (`components/display-shelf.tsx`) of up to ten films, replacing Top Four. Spines take the cover's colour and a band for the owned edition (Criterion mark, Blu-ray, 4K, DVD); tapping one slides it out and turns it to show the cover. Each edition can pick its cover from the film's bundled posters (`DiscItem.cover`); an uploaded image still wins. Backups include `shelf` and still write `topFour`.

## v12.7 — Poster wall look and the shelf page

- Overall look follows the "Poster Wall" option: near-black (#050505), white accent, heavy tight sans headings and a floating pill menu bar on phones (labels kept for screen readers).
- Home: a full-bleed wall of 12 posters (shelf films, then recent additions, then films from the library), the headline, the stats, then a "Visit my shelf" card, then Recently added.
- The shelf now has its own page at `#/shelf` (route kind `shelf`), styled as "The Den": walnut, brass, lamp glow, DM Serif Display spine titles. The font is bundled in `public/fonts` (OFL), so there are no outside requests.
- No storage changes: same keys, backup still version 2.

## v12.8 — 10,672 films on disc, sharded credits, averages

- Library grew from 2,258 to 10,672 films: `scripts/expand-library.mjs` adds TMDB films with 300+ votes that are likely on disc (`likelyOnDisc`: a TMDB physical release, released 2012 or earlier, or a cinema run of more than 45 days before digital). Short films (40 minutes or less) and streaming-only films are left out. New films are in `app/film-expansion-3.json`, with one 342px poster each and `discs` (formats from TMDB's release notes, shown on the film page).
- Ten streaming-only films from the original list are excluded in `STREAMING_ONLY` (`app/film-library.ts`).
- Nine films that had been matched to the wrong TMDB entry (Birdman, Split, The Witch, Under the Skin, Enemy, A Silent Voice, Crash, Unfriended, Oculus) are fixed in `scripts/tmdb-overrides.json`.
- Credits are split into 256 film shards and 256 people shards (`lib/credit-shards.ts`, `scripts/credit-shards.mjs`). Hooks: `useFilmCredits(key)`, `usePersonCredits(slug)`. The full slim file is `data/credits.json` (not served).
- Person pages group films by the person's main role (directing ×2, writing ×1.5, cast ×1.2 weighting over raw counts).
- Home stats: Collected, Wanted, Avg rating, Avg paid.
- File budget: about 17,100 files in `public/` (Cloudflare free plan limit 20,000 per deployment).
- Next big idea from the owner: friends who can see each other's shelves and wantlists. That needs accounts and a sync service (e.g. D1 + auth on the same Cloudflare account); the app is local-only today.

## v12.9 audit and v12.10 follow-up

- `AUDIT.md` lists every finding and its status.
- Uploaded covers are stored in IndexedDB (`lib/image-store.ts`, database `shelf-images`). `disc-archive:items:v1` holds `idb:<16 hex>` in `artworkUrl`; the app swaps them back for data: URLs on load, so screens and backups see ordinary images. Inline images from older versions move over on first load; unused images are swept after each save (keeping those the recovery copy needs). Key names and backup version 2 are unchanged.
- `scripts/library-includes.json`: TMDB ids always added by `expand-library.mjs`.
- vinext 1.4.9: build files are now under `/_next/static/` (cached for a year via `public/_headers`).

## v12.11 — shelf page refresh

- The shelf page no longer scrolls sideways on phones (the lamp glow was 760px wide; `.den-shell` and `body` now clip horizontal overflow).
- Spines share the row's width (`--n` on `.shelf-unit`, container query units on `.shelf-row`), so ten films fit on a 320px screen. Each case is also a size container: narrow spines show short bands (BD, 4K).
- A film taken off the shelf floats over it as `.shelf-pullout` (placed by `DisplayShelf` from its spine's position) instead of widening the row.
- Cabinet look: panelled back wall, frame, brass picture light, bookends and a "The Collection" nameplate. `ShelfStats` shows format counts, year range and decades.
- "Waiting in the wings": up to 12 owned films not on the shelf; one tap puts a film on the shelf.

## v12.12

- Settings is its own page (`#/settings`, route kind `settings`): App (install, update, version), Backup & restore, Export. The old panel above every page and `dataToolsOpen` are gone. No tab is lit there, so any tab leaves it.
- A film taken off the shelf shows a larger cover (200–240px wide, up to 220px on phones); the cabinet no longer clips it.
- `ROADMAP.md` holds the owner's later ideas (TV, collection value, social, news, marketplace) with suggested order.

## v12.13 — collection value

- `DiscItem.value` (optional, AUD): "Worth now", set in the editor's Purchase section for owned editions. Stored in the same items key; backups carry it (still version 2; older versions ignore it). CSV collection export adds a "Worth now (AUD)" column.
- `lib/collection-value.ts` → `valueCollection(items)`: each owned edition's worth is its value, else price paid, else the average of the owner's other editions in that format, else the collection average, else 0. Gain/loss counts only editions with both a price and a value. Tested in `tests/collection-value.test.mjs`.
- `#/value` page (`components/collection-value-page.tsx`): total, gain/loss, paid and averages, how much is estimated, by format, most valuable (tap to edit). Home has a "Collection value" card; Collection can sort by worth.
- Market prices are not connected yet: a source (e.g. eBay's API) needs a developer account and its terms checked. It would slot in as a step between "your value" and "price paid".
- Accessibility at desktop width: header tabs no longer point at missing panels (`aria-controls` cleared); the logo button's spoken name starts with its visible text. axe is clean at 390px and 1280px.

## v12.14 — value ranges, condition and store

- `DiscItem.condition` ("new" | "used", optional) and `DiscItem.source` (store, free text up to 60 characters, with suggestions from `COMMON_STORES` plus stores already used). Owned editions only; in backups and the CSV export.
- `valueCollection` now returns a range per edition and in total (`low`/`high`, `totalLow`/`totalHigh`): the span of "Worth now" and price paid, or the 25th–75th percentile of comparable editions (same format and condition first: source `similar`). Also `byStore` and `byCondition`.
- Value page shows the range, "Where you buy" and "New and second-hand". `ROADMAP.md` has notes on eBay, Amazon and iMusic as automatic price sources.

## v12.15 — worth first, spending private

- The value page leads with worth (range, average worth, top edition, how many you valued). Spending (you paid, average paid, worth vs paid, where you buy, new and second-hand, the Paid column by format) sits in a "Spending" section behind a switch, off by default.
- The switch is saved in a new key `disc-archive:show-spending:v1` ("1" or "0"); existing keys are unchanged. Home's fourth stat is now Worth (whole dollars under $1,000, then compact, e.g. $4.2K) and the Home value card no longer mentions spending.

## v12.16 — shelf themes

- Four shelf page styles: The Den (default), Gallery, Noir, Video Store. Chosen with the "Shelf style" radio group under the shelf; saved in the new key `disc-archive:shelf-theme:v1`. `data-shelf-theme` is set on `.site-frame` only on the shelf page, so Home's walnut teaser card is unaffected.
- The Den's text, accent and panel colours are now variables (`--den-bg`, `--den-ink`, `--den-ink-soft`, `--den-muted`, `--den-panel`, `--den-on-accent`, `--den-glow`, `--den-header`, `--den-nav`, plus `--brass` and `--den-serif`). Each theme sets those and overrides the materials (wall, frame, light, bookends, plank, nameplate) in the "Shelf themes" block at the end of `globals.css`. To add a theme: add it to `SHELF_THEMES` in `app/page.tsx`, a swatch class and a CSS block.
- Spine buttons are named by hidden text (the format band no longer clashes with the spoken name). axe is clean on every theme at 390px and 1280px.

## v12.17 — custom bookends, regal Den, Neon Room

- **Bookends** (`components/bookends.tsx`): eight original film-themed cut-metal designs (classic plate, cine camera, film reel + clapperboard, popcorn, director's chair, retro TV, rocket, ghost), drawn as evenodd paths in an 80×120 viewBox; the right one is mirrored. Their colour comes from `--be-hi/--be-mid/--be-lo`, set per theme (gold, black, chrome, neon pink/cyan). No licensed characters: keep new designs original.
- They are `li.shelf-bookend` items at each end of `.shelf-row` (replacing the old `::before/::after` plates). Width `--be-w` shrinks with the number of slots; the spine width formula subtracts both bookends and the gaps, so ten films plus bookends still fit at 320px (spines 18px min on phones).
- Picker under "Shelf style": Left / Right radio tiles and an "Engraving" field (14 characters) that replaces "The Collection" on the nameplate. Saved in the new key `disc-archive:bookends:v1` as `{left, right, name}`, read through `bookendSettingsFrom` (bad values fall back to defaults).
- **The Den** is now regal: oxblood damask wall, mahogany case with gold inlay lines, a crown moulding (`.shelf-unit::before`), gold-edged plank and an italic serif nameplate. Scoped to `[data-shelf-theme="den"]`.
- **Neon Room** replaces Video Store (id `neon`; a saved `video` is read as `neon`). Dark wall, an animated RGB LED border with a blurred glow behind the case (`.shelf-unit::after`, z-index -1 inside the isolated `.den-shell`), LED strip under the plank. Animation stops with `prefers-reduced-motion`.
- Checked: tsc, lint, 50 tests, build; axe clean on all four themes at 320/390/1280; no row overflow; choices persist across reloads.

## v12.18 — drifting Home wall, collection shelves view

- **Home wall** now drifts slowly upward through the owner's own posters (shelf films first, then the collection, up to 48; topped up from the film library to whole rows of six, minimum 24). The wall is rendered twice (second copy `aria-hidden`) and animated `translateY(-50%)` over `rows × 14s`; stops with `prefers-reduced-motion`. Headline is now "Pull one off the shelf." (other options were offered to the user).
- **Shelves view** (`components/library-stacks.tsx`): a third collection view (`ViewMode` "shelves", saved in the existing `disc-archive:view:v1`), only on the Collection tab; on Wantlist/Library it shows the grid. Every edition spine out on library shelving; each wrapped line is exactly `--row + --plank` high so one repeating gradient draws all the planks. Divider cards mark where a group starts: letter (A–Z), decade (Year), director, format (Criterion, 4K UHD, Blu-ray, DVD), month added (Recently added); no dividers for price/worth sorts or while searching (`stackGroup` in `app/page.tsx`). Tapping a spine lifts it and shows a sticky card with the cover, Open film and Edit edition.
- New collection sorts: Director (then year), Year oldest/newest, Format.
- The view buttons are now shown on phones too (they were hidden under 700px).
- `useCoverColour` and `isLight` are exported from `display-shelf.tsx` for the spines.

## v12.19 — Home and Profile split

- **Home** (`tab === "home"`) is now the intro to the site, ready for accounts: the drifting poster wall and headline with "My profile" and "Browse the library" buttons, three feature cards (Collection, Shelf, Value) and "Today's picks", 12 films from `FEATURED_FILMS` (the original hand-picked library list, exported from `app/film-library.ts`) chosen by the day number (`pickDay`, set in the load effect to avoid a hydration mismatch).
- **Profile** is a new route `#/profile` (`AppRoute` kind "profile", `openProfile`), reached from the avatar button in the header. It holds what Home used to: avatar + name ("Collecting since …" from the earliest `addedAt`), the four figures (Collected / Wanted / Avg rating / Worth, the first, second and fourth link on), "On my shelf" (top-ten posters, like Letterboxd favourites; the shelf teaser when empty), the collection value card, "My collection at a glance" (`ShelfStats` over every owned edition) and Recently added.
- The name is optional and local: new key `disc-archive:profile:v1` = `{ name }` (40 characters). Initials show in the avatar; without a name a person icon shows.
- The shelf page's back button and the value page's Back now return to the profile. No nav tab is lit on profile, shelf, value or settings; film and person pages still light Film Library.
- When accounts arrive, this route becomes `/@username` and Home gains the news and friends feed.

## v12.20 — accounts, sync and following (switched off until Supabase is configured)

- **Backend: Supabase.** `supabase/schema.sql` creates `profiles`, `editions`, `user_state`, `follows`, the views `public_editions` / `public_user_state`, the sign-up trigger (`handle_new_user`, username from sign-up metadata) and `username_available()`. Row level security: each person reads and writes only their own rows; others read through the views, which leave out price, worth, condition, shop, purchase date, notes and poster choices. Tested in PGlite with stand-ins for Supabase's `auth` schema (21 checks, scratchpad `pg/rls-test.mjs`). The script is safe to run again.
- **Config:** `lib/cloud-config.ts` (`SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, both public). Empty = accounts off; the app behaves as before and Settings says accounts are being set up.
- **Sync** (`lib/cloud-sync.ts`, pure, 8 tests; `lib/use-cloud-account.ts` hook; `lib/cloud-client.ts` network): three-way merge per edition against a base of `{hash, server updated_at}` saved in the new key `disc-archive:sync:v1`. Local change wins over a remote change; an edit beats a delete; deletes are soft (`deleted = true`, private fields cleared). Shelf, ratings, theme, bookends and poster choices are one `user_state` record. Runs on sign-in, when the app comes back into view, and 3 s after a change. Uploaded photos (IndexedDB) do not sync yet; only bundled posters travel. Signing into a different account on a device keeps the old collection in `disc-archive:items:v1:before-account-switch` and shows the new account's.
- **Screens:** Settings > Account (create account: name, username, email, password; sign in; sync status; "Show my collection's worth on my profile"; sign out) in `components/account-panel.tsx`. `#/people` (search, following, followers), `#/@username` (someone's profile, shelf, collection and wantlist in grid or shelves view, follow button) and Home's "New on their shelves" feed in `components/social.tsx`. Own profile shows @username, follower counts and Find people.
- `@supabase/supabase-js` is loaded with a dynamic import (its own ~218 KB chunk), so the first page is unchanged.

## v12.21 — accounts switched on

- Supabase project `qejtagfmutyusdepijcu` (URL and publishable key in `lib/cloud-config.ts`; both public). Schema from `supabase/schema.sql` applied by the owner in the SQL editor; "Confirm email" is off for the beta (Supabase's built-in mailer only reaches team addresses).
- Live end-to-end test (scratchpad `live.cjs`, two devices + a second account, 23 checks): sign-up, sync both ways (collection, shelf, ratings, name, theme, deletes), private fields never visible to others, people search, public profile in grid and shelves view, follow, Home feed, follower count, sign-out keeps the device's data. axe clean on Settings, People and a public profile.
- Fixes found live: people search no longer strips "_" from usernames; sign-out is this device only (`scope: "local"`), so other phones stay signed in.
- Testing here needs the "shelf" cloud environment (allows the Supabase host); Node scripts need `NODE_USE_ENV_PROXY=1 NO_PROXY=localhost,127.0.0.1`, and Playwright `proxy: { server: HTTPS_PROXY, bypass: "localhost,127.0.0.1" }`.
- Test accounts `qa_alpha_*` / `qa_bravo_*` (emails `qa.*@example.com`) were made by the live test; delete them in Supabase > Authentication > Users.

## v12.22 — spine designs

- Four case designs, chosen in Settings → Shelf appearance (previews use the person's own editions, a mix of formats; well-known films when the collection is small): **Cinematic** (default: poster edge to edge, cropped at its busiest column, title on a dark band), **Filmstrip** (matte charcoal, a strip of art in the bottom 23% of a DVD-height slot so strips line up across formats), **Original** (poster colour deepened, the film's TMDB title logo, condensed text when there is none), **Archive** (white, acquisition number at the top, poster-colour band, black format mark).
- `components/movie-spine.tsx`: `MovieSpine` (case shell + printed spine + `FormatHeader` + `CaseReflections`), the four design components, `caseInfo` (height against a DVD case: Blu-ray/4K 90%, Steelbook 91%, Criterion 93%; thickness; box sets 1.7× wide from "box set" in edition/packaging or 4+ discs), `titleLines` (one, two or three balanced lines). Used by the top-ten shelf (`display-shelf.tsx`), collection shelves (`library-stacks.tsx`) and public profiles (`social.tsx`, in the owner's design).
- Format headers are text look-alikes (blue BLU-RAY band, 4K / ULTRA HD, DVD / VIDEO, Criterion "C"), not copies of the logos.
- `lib/spine-colours.ts`: dominant/accent colour (saturation-weighted hue histogram) and focus point from a 24×36 canvas; deterministic fallback colour per edition; caches in new keys `disc-archive:spine-colours:v1` and `disc-archive:spine-logos:v1` (capped at 4000). Art and colours load only for cases within 400px of the screen (one shared IntersectionObserver). 1200 editions: 71 images at first, 60 fps scrolling.
- The design is stored in new key `disc-archive:spine-design:v1` and synced inside `user_state.bookends` as `spineDesign` (no schema change).
- **Logos**: Worker route `/api/logo?title=&year=` (`worker/logo.ts`) finds the film on TMDB (same title, year ±1), picks a wide English/textless PNG logo and serves it from Shelf's own domain, edge-cached 30 days; the service worker keeps them in `shelf-logos-v1` for offline. Needs the Worker secret **`TMDB_API_KEY`** (Cloudflare → Workers → shelf → Settings → Variables and Secrets; v3 key or v4 token). Without it `/api/logo?status=1` says `configured: false` and Original spines use text. Locally, workerd cannot resolve DNS in the cloud sandbox, so the handler was tested under Node and in Playwright through `page.route` (scratchpad `spines.mjs`).
- Font: Oswald (OFL) bundled in `public/fonts`. Use `cqw`/`cqh` (not `cqi`/`cqb`) inside vertical text: logical container units follow the element's writing mode.
- Known limits: a single 30+ letter word, or a very long title on a phone in Archive, still ends in an ellipsis at the 6px minimum size.

## v12.23 — cleaner cases, one tap to the shelf

- Owner compared 12.22 with reference spines and found it "not quite as clean". Cases are now one black case with no coloured rims; the format shows only in a glossy cap at the top (Blu-ray: disc mark + "Blu-ray" / DISC in blue; DVD / VIDEO and 4K / ULTRA HD in black). Heights are closer (Blu-ray/4K 94%, Steelbook 95%, Criterion 96% of a DVD) so the shelf reads as one line. Reflections are a soft edge highlight only. Titles are bold Oswald capitals.
- Cinematic: the poster shows clearly at the top; the title sits low over a dark fade. Filmstrip: matte black, centred title, a framed picture (zoomed on the upper part of the poster) at the foot. Collection shelves have 4px gaps.
- Home: "Visit my shelf" is now the first button in the hero (My profile beside it).
- Side-by-side check with the owner's reference films: scratchpad `ref.mjs`.

## v12.24 — new Home copy

- Hero: "Some films are / worth owning." with "Streaming comes and goes. Your collection stays. Catalogue your films, showcase your favourites and find your next addition." Brand subtitle: "LONG LIVE PHYSICAL MEDIA." (v12.25 shows it on phones too, smaller, with a shadow over the Home wall).

## v12.26 — News & sales

- New page `#/news` (`components/news.tsx`) and a "News & sales" section on Home (`NewsTeaser`, after the hero). Filters: All, For you, Sales, Label announcements, 4K & anniversaries, New editions, Out this week, Pre-orders. Every card links out (new tab, `noopener`); no outside images are shown.
- Worker route `/api/news` (`worker/news.ts`), edge-cached 30 min, ~19 subrequests per refresh:
  - Headlines: blu-ray.com `rss/newsfeed.xml` (covers Criterion, Arrow, Imprint, 88 Films, Kino… announcements), blu-ray.com `rss/newreleasesfeed.xml` (out this week, merged per film), Eureka `/feed/`. Classified into announcement / release / offer / news with label and tags (4K, Anniversary, Restoration, Limited, Box set); sales charts and giveaways dropped.
  - Sales and pre-orders: Shopify `collections.json` / `products.json` of Vinegar Syndrome (USD) and Via Vision & Imprint (AUD). A sale collection counts only if its median markdown is ≥20% and 15 points above the store's usual discount (Via Vision lists most titles under RRP all year, so old "Black Friday" collections are ignored).
  - Not available: criterion.com and Kino Lorber block automated requests; Arrow and Umbrella have no feed or public product list. Criterion and Arrow news comes through blu-ray.com.
- Client: `lib/news.ts` (`useNews`, fetched only on Home and News; last copy in new key `disc-archive:news:v1` for offline; the service worker also keeps `/api/news` network-first), `lib/news-match.ts` (pure: matches headlines and products to owned/wanted films by normalised title and year; "For you" also includes labels the person collects).
- Tests: `tests/news.test.mjs`. Local check: workerd here cannot resolve DNS, so `gatherNews` was run under Node against the live sources (scratchpad `run-news.mjs`) and the UI tested with that payload via `page.route` (`news-ui.cjs`).

## v12.27 — News under Today's picks

- Home's News & sales section (`NewsTeaser`) now sits after "Today's picks", at the end of Home.
- The section always shows its heading and "All news" button; before news arrives it says "Gathering the latest news…", and if loading fails, "News could not be loaded just now."

## v12.28 — barcode scanning

- **Scan** button in the header (icon only on phones) and a "Scan the barcode" button at the top of Add an edition. The scanner opens the back camera; Android Chrome reads EAN/UPC with its own `BarcodeDetector`, other browsers use the bundled zxing-wasm reader (`public/zxing/zxing_reader-3.1.9.wasm`, loaded only when needed, never from a CDN). A code must be read twice in a row before it is used. Torch button where the camera has one; "Or type the number" always works (and is the fallback when the camera is denied or missing).
- `Permissions-Policy` now allows `camera=(self)` (it was `camera=()`, which blocked any camera use).
- Lookup order (`lib/barcode.ts`): this device's memory (new key `disc-archive:barcodes:v1`) → the shared Supabase table `barcodes` → `/api/barcode` (`worker/barcode.ts`, UPCitemdb free trial: 100 lookups a day per address, results cached at the edge 30 days, misses 7 days; 503 "busy" when the allowance is gone). The product name becomes film, year, format, packaging, edition and label (`lib/barcode-match.ts`), matched to the film library; if unsure the person picks from close titles or searches.
- The match opens Add an edition pre-filled ("From barcode …"). What the person saves is remembered for that barcode on the device and, when signed in, added to the shared table (first answer wins), so the next scan of that case is instant for everyone.
- **Owner action:** run `supabase/barcodes.sql` (also appended to `schema.sql`) in the Supabase SQL editor to turn on shared barcodes. Until then the app silently skips that step.
- Tests: `tests/barcode.test.mjs` (check digits, product names, library matching, Worker parsing). Browser check with a fake camera feeding a generated EAN-13: read and matched in ~1.3 s, editor pre-filled, remembered on rescan with no lookup, duplicate warning, unknown → search → pick, busy, bad number, camera denied, camera stops on close; axe clean at 390 and 1280.

## v12.29 — clearer update failure

- The owner's installed app was stuck on 12.25 after the workers.dev subdomain changed: the old address no longer answers, and Update said "You're offline" for any failure. Update now says Shelf couldn't reach its website (and to open the new link) when the device is online, and keeps the offline message only when it really is offline.
- Note: localStorage and IndexedDB belong to an address. An app installed from the old address keeps its data there; to carry it over, sign in (sync) or use Settings → Download backup in the old app, then Restore backup in the new one.

## v12.30 — install bar for everyone

- Owner: "I click the link but it takes me straight to the site. This needs to be super easy for anyone." Installing was only in Settings.
- `InstallBanner` (components/install-app-button.tsx) shows "Get the Shelf app · Install" on every page when Shelf is open in a browser tab (never inside the installed app, never on browsers that cannot install). Where the browser gives an install event (Android Chrome/Edge, desktop Chrome) one tap opens the browser's own install prompt; elsewhere (iPhone, Samsung, Firefox Android, in-app browsers) it opens the step-by-step dialog, which is now a shared `InstallHelpDialog`. "Not now" hides it for 7 days (new key `disc-archive:install-banner:v1`).
- A link ending in `/?install` always shows the bar and, where one tap is not possible, opens the steps straight away: the link to send friends.
- Hidden while the editor or scanner is open. Checked: Android (prompt fires, bar goes), iPhone (steps), Instagram in-app (open-in-browser steps + copy link), desktop; axe clean at 390 and 1280.

## v12.31 — forgot password

- Sign in now has **Forgot password?** → "Reset your password" (email) → `resetPasswordForEmail` with `redirectTo` = this address + `/?reset`. The email link lands with the session in the hash (implicit flow); `takeAuthFromUrl` (lib/cloud-client.ts) sets the session, removes the tokens from the address, goes to Settings, and the account panel shows **Choose a new password** (`updateUser`). Expired or used links show "That email link has expired or was already used. Ask for a new one below."
- Sign-up confirmation emails now link back to this address (`emailRedirectTo`), not to Supabase's Site URL.
- **Owner action (Supabase dashboard → Authentication → URL Configuration):** set Site URL to the current Shelf address and add `https://<current address>/**` to Redirect URLs. Supabase only sends people back to listed addresses; anything else falls back to the Site URL.
- Checked with Supabase mocked (no real emails): request, landing, new password saved and signed in, expired link.

## v12.32 — bulk import from CSV

- Settings → **Import**: "Import from CSV" and "Download a template". Choosing a file opens a preview: columns found, Collection or Wantlist, a summary (matched to the library / not in the library, added as written / already on your shelf, skipped / repeated in the file, added once) and the list. Import adds everything at once; **Undo** stays until the next import.
- `lib/csv-import.ts` (pure): `parseCsv` (quotes, line breaks in quotes, BOM; comma, semicolon or tab), `detectColumns` (headings from Shelf's own export, CLZ, Blu-ray.com, Letterboxd and plain lists; no headings = titles in column 1, years in column 2), `rowsFromCsv` (format/packaging words, money in any form, dates day-first when unsure, ratings out of 5/10/100, barcodes, status column), `planImport` (library match by title then year; no year = first film of that name in the library, flagged; duplicates skipped against the shelf and within the file, keeping the fuller row). Up to 5,000 rows a file; .xlsx/.numbers files get "save as CSV" help.
- Matched rows take the library's title, year, director and genre. Ratings fill only films without one. Barcodes in the file are remembered on this device for scanning (not shared).
- `filmOfProduct` (barcode-match.ts) no longer cuts titles at ordinary words (New, Limited, Digital, Import…) unless they follow a separator.
- Checked: tests (80), 42-row file (matching, prices, dates, re-import all skipped, Undo), 5,000-row file (preview 0.13 s, import 0.4 s), axe clean.

## v12.33 — barcodes: sideways cases and Australian releases

- Owner: scanning works "probably 50/50"; wants most Australian discs to work.
- Reading: the bundled decoder (iPhone and other browsers without `BarcodeDetector`) only looked at a level band across the middle, so barcodes printed sideways never read (confirmed with a fake camera: old code never read a rotated EAN-13; new code reads level, sideways and tilted in ~1.8 s). It now alternates the middle band and the whole frame with `tryRotate`.
- Lookup: `worker/barcode.ts` asks **eBay Australia** first (Browse API `item_summary/search?gtin=`, marketplace `EBAY_AU`, client-credentials token cached in the isolate) when the Worker secrets `EBAY_CLIENT_ID` and `EBAY_CLIENT_SECRET` exist. Item specifics (Movie/TV Title, Format, Release Year, Studio) win; otherwise `nameFromListings` (lib/barcode-match.ts) votes across listing titles, dropping seller noise ("BRAND NEW", "Region B", "FREE POST") and non-disc categories. Then UPCitemdb as before. Edge cache key is now `barcode/v2/<code>` so old misses don't hide eBay answers.
- A product's brand is used as the label when no known label is named; Roadshow, Madman and Via Vision added to the known labels.
- **Owner action:** create a free eBay developer keyset (developer.ebay.com → Application Keys → Production) and add `EBAY_CLIENT_ID` (App ID) and `EBAY_CLIENT_SECRET` (Cert ID) as Secrets on the shelf Worker (Cloudflare → Workers & Pages → shelf → Settings → Variables and Secrets). Without them the scanner works as in 12.32.
- The test module loader (scripts/import-tmdb.mjs `loadModule`) now provides console, btoa, URL, Request, Response and Headers.

## v12.34 — sign-up and first-run polish (friend's UX feedback)

- Sign-up problems now show under the field they belong to (username, email, password), with the field outlined and focused; other problems stay under the button. The username rules ("3 to 20 characters: lower-case letters, numbers and _") and "At least 8 characters" show under their fields from the start.
- After a successful sign-up the app goes to Home (was: stayed in Settings).
- **Welcome** (components/welcome.tsx): shown once per device to an account created in the last 3 days (new key `disc-archive:welcome:v1`). Three steps: the bottom bar explained; what Collected, Wanted, Avg rating, Worth and Top ten mean (and that prices and notes are private); Get started (Scan a disc, Add a film by name → Library, Import a list → Settings › Import, Find friends → People, Choose your shelf style → Settings › Shelf appearance). Skip or close any time.
- Friends' profiles show only the figures they have: Avg rating only with ratings, Worth only when shared (no "—" tiles). Own profile unchanged (its Worth tile leads to the value page).
- The install bar no longer shows on Settings (it covered the Create account button; Settings has its own install button).
- Checked with Supabase mocked: field errors, focus, error clearing, taken email, landing on Home, welcome steps and actions, welcome not shown twice, 2-tile friend stats; axe clean.

## v12.35 — stars rate the edition, not the film

The owner doesn't want Shelf to become another film-rating app. Stars now rate the copy you own: picture, extras, packaging, condition.

- Same storage: `disc-archive:ratings:v1` and the synced `ratings` column. Edition ratings are keyed `e:<item id>` (`lib/edition-ratings.ts`).
- Migration: an effect runs `migrateRatings` whenever ratings or items change. An old film-key rating is copied onto each owned edition of that film, then dropped. Film ratings with no owned edition are kept but never shown or averaged. Old devices syncing film keys back get migrated again.
- Stars show only on owned editions: collection cards, Home "Recently added", and each owned edition on the film page (with a one-line explanation). Not on library cards, wantlist cards or the film header.
- Deleting an edition (or Undo after a CSV import) removes its rating.
- Profile tile "Avg rating" → "Edition rating", averaged over owned editions only. The public profile does the same using the friend's edition ids. The welcome text explains it.
- CSV export: "Edition rating" column (collection only). CSV import accepts "Edition rating", and applies stars to the imported owned editions.
- Tests: `tests/edition-ratings.test.mjs`.

## v12.36 — fixes from an outside design review

- Director filter: `lib/directors.ts` merges spellings (accents, punctuation, "A and B" order) and lists each co-director separately. Credits themselves are unchanged.
- Regions: `lib/regions.ts` gives DVD 1–6, Blu-ray A/B/C. New editions default to unknown (was B). Warns for anything a standard Australian player won't read.
- Add form: essentials first, the rest under "Add details" (open when editing; reopens if a hidden field is invalid). Director and genre are filled from the library on save. Scanned discs get "Add & scan next".
- The save footer was `bottom: -30px`, which cut it off; now pinned at 0.
- Wording: "Add to collection/wantlist" (was "Add to shelf"), spine hint, value card. Empty Collection offers Scan and Import. Darker band behind the Home tabs.
- Left for the owner to decide: name, hero, "Shelf" vocabulary, share image, visual direction, privacy/contact pages, TMDB commercial licence.
- Seen live: the `barcodes` table does not exist in Supabase yet (`supabase/barcodes.sql` not run).

## v12.37 — add in a few taps, finer conditions, VHS

- Add form: film (`components/film-field.tsx`, picks from the library via `lib/film-search.ts`, shared with the scanner), format, condition, Collection/Wantlist (`components/chip-group.tsx`). Everything else is under "Add details". Format starts as the last one added. "Add & next" saves and clears for the next one. Warns when you already own the film.
- Conditions: `lib/conditions.ts`. `condition` stays new/used (database check, value estimates); the finer answer is `grade`. "Second-hand" shows only on copies already saved that way.
- Grade sync needs `supabase/grades.sql`. `mergeEditions` sends grades only after a pulled row has a `grade` key, so sync works with or without the column; until then grades stay on the device. Grades are private.
- VHS: format, tape cases, PAL/NTSC/SECAM instead of regions, thicker spine with its own cap, stats, sort, CSV and barcode names. The library has no VHS release data.
- Owner still to run in Supabase: `supabase/barcodes.sql`, `supabase/grades.sql`.

## v12.38 — collector's report

- `#/report` (`components/collection-report-page.tsx`), opened from the profile. Figures come from `lib/collection-report.ts` (pure, tested): formats and labels count copies; directors, decades and genres count films once. Formats, directors and genres open the collection filtered.
- No activity calendar or date-added figures: the owner doesn't want them.
- Director portraits: `scripts/bundle-faces.mjs` writes `public/data/faces/<shard>.json` (base64 WebP, 256 files, 15 MB), matched through a film each person directed. Run it again after the library grows. Packed because Cloudflare allows 20,000 files and the build is at about 17,400.
- Format colours are fixed per format and checked for colour-blind separation on the dark surface; keep `FORMAT_COLOURS` order.
- "Share as picture" draws a 1080×1920 PNG on the device (`lib/report-image.ts`); nothing is uploaded. It leaves out prices and worth.

## v12.39 — Coming soon

- `#/coming-soon` (`components/coming-soon.tsx`), opened from a row on Home. `lib/upcoming.ts` reads release dates out of the blu-ray.com **news RSS feed** that `/api/news` already fetches (`upcoming` in the payload) and splits monthly label lists into one entry per film.
- **Sources, checked 2026-12-22.** blu-ray.com's legal page allows its RSS feeds and forbids crawling its pages, including the release calendar: do not scrape it. The terms of Umbrella, Second Sight and Via Vision/Imprint forbid automated reading, so Coming soon only links to their pre-order pages. Criterion and Kino Lorber block automated visits. The older sales and pre-order lists on the News page still read Via Vision's store (`STORES` in `worker/news.ts`): the owner has been told and is to decide.
- The feed holds about three weeks, so earlier finds are kept on the device (`disc-archive:upcoming:v1`) and, best effort, in the edge cache.
- "Want" opens the wantlist form filled in with label, format and "Due …" in the notes.

## v12.40 — share the shelf, more films

- "Share as picture" on the shelf page draws the cabinet as a 1080×1350 PNG on the device (`lib/shelf-image.ts`: all four themes, four spine designs, bookends, engraving). If the shelf CSS changes, change it there too. `lib/share-picture.ts` opens the share menu or saves the file; the collector's report uses it as well.
- 72 films from the Coming soon list were added to the library (ids in `scripts/library-includes.json`). To run the importer for the includes alone: `--min-votes 9999999`.
- **Before going public** the owner will email the labels for permission (Via Vision/Imprint, Umbrella, Second Sight). Decided 2026-12-22: Via Vision's store stays on the News page until then. If they say no, remove it from `STORES` in `worker/news.ts`.

## v12.41 — shelf link for people without an account

- `#/@<username>` now opens without signing in when the owner has turned on **Settings → Shelf link** (`components/shelf-link.tsx`; also "Share a link" on the shelf page). Off by default. Signed-in people see profiles as before.
- Database: `supabase/share-link.sql` (also in `schema.sql`) adds `profiles.share_link` and the function `shared_shelf(name)`, the **only** thing a signed-out visitor can call for this. No table or view is opened to `anon`. It leaves out prices, worth, notes, condition, shop, purchase date, follows and account ids. Tested on a local Postgres 16 as the `anon` role. Keep new private columns out of it.
- Until the owner runs that SQL, the setting says links aren't switched on and visitors see "This shelf isn't shared"; nothing else is affected (`share_link` is deliberately not in `PROFILE_COLUMNS`).
- The public page shows the owner's cabinet: `DisplayShelf` with `ownerName` and no edit handlers.
- Owner still to run in Supabase: `barcodes.sql`, `grades.sql`, `share-link.sql`.

## v12.42 — cabinets rendered in 3D, with a light switch

- The CSS-drawn cabinets are gone. Each style is a Blender model (`scripts/cabinet/render.py`, setup in its docstring) rendered light on and light off, wide and phone, and packed by `scripts/cabinet/pack.py` into `public/cabinets/*.webp` (16 files). `.shelf-cab.on` fades over `.shelf-cab.off`. `SIZES` in the script and `--cab-h`/`--cab-plank` in the CSS must match.
- "Cabinet light" is `BookendSettings.light` (stored, synced and shown to visitors with the bookends; missing means on). A visitor can flip it for their own visit only (`DisplayShelf` without `onLight`).
- Light off dims the row, drops the highlight on each case and the glow on the wall. The picture to share uses the same renders and the switch's setting.

## v12.43 — accounts and privacy (step 1 of the product plan)

- **Trying without an account**: `lib/trial.ts`, 20 films (collection and wantlist together). `needsAccount()` in `app/page.tsx` guards every way of adding: Add, scanner, library Own/Want, Coming soon, save; CSV import takes the first ones that fit (`room`). Nothing saved is locked: bigger collections stay fully editable, and **restoring a backup is never limited**. `account.known` is true when signed in, when this device has synced with an account before (signed out, offline), or when accounts aren't configured.
- **Who can see what**: `supabase/privacy.sql` (also in `schema.sql`) adds `show_profile`, `show_collection`, `show_wantlist`, `show_ratings`. Existing accounts keep showing everything; new ones start with the three lists hidden. Enforced in the `profiles` policy, `public_editions`, `public_user_state` and `shared_shelf`, never in the app alone. The shelf link works even when `show_profile` is off. Like `share_link`, the columns are NOT in `PROFILE_COLUMNS`; `getPrivacy` returns "unavailable" until the SQL is run. UI: `components/privacy-choices.tsx`, in Settings and as a welcome step.
- **Shelf cases**: `lib/shelf-cases.ts` saves the ten shelf films' format, label etc. in `bookends.cases`, so spines are right when the collection is hidden. `stateHash` ignores `cases` on purpose (a stale device must not look changed and overwrite a newer shelf); `casesAreOld` sends them when nothing else differs.
- Next: step 2, curated shelves.

## v12.50 — The whole app on the shelf

- The look lives in `:root` (colours, `--wood`, `--yolk`, Barlow and Barlow Condensed). Use the variables; don't add fixed blacks. Only weights 400, 600 (text) and 700 (headings) are bundled.
- `.is-den` (My Shelf) sets the old neutrals back, because its cabinet themes bring their own colours.
- Library shelves (`.stacks`) and the shared report picture (`lib/report-image.ts`) follow the same look. The app icon is unchanged.

## v12.49 — On the shelf: Home for a collection

- With at least one owned edition, Home is `components/shelf-home.tsx`: the collection A to Z with the newest facing out, then unwatched films with tonight's pick (`dailyPick`: the same film all day). Without one it is still the visitors' `wall-home`.
- Cases are `MovieSpine` and `CasePull`, so the chosen spine design carries over. Rows show at most 50 cases round the one in focus (`shelfWindow`); small collections face out more (`facesOut`).
- `COLLECTOR_SCRIPT` in `app/layout.tsx` marks `<html data-collector>` before the app starts, so the visitors' Home never flashes up.
- The look is a set of variables on `.is-shelf-home` (site frame), with Barlow served from `public/fonts`.

## v12.48 — Tonight, watched, doubles, insurance list

- `lib/owned-films.ts`: `ownedFilms` turns copies into films (a box set stands for `copy.films`), `markWatched`, `pickFilm`, `findDoubles`. Pages in `components/tonight.tsx` (`#/tonight`, `#/doubles`).
- `CopyDetails` gained `watched` ("yes" or a day) and `films`. They sync in their own column, `viewing` (`supabase/viewing.sql`, also in `schema.sql`), because 12.47 drops unknown fields of `copy_details` and sends the row back. **New per-copy fields need a new column, not a new key.** Never public.
- `mergeEditions` now fingerprints what it kept, not what came down, so a future unknown key can't bounce.
- `lib/insurance.ts` + `components/insurance-page.tsx` (`#/insurance`): the owner's own numbers only, never the estimates. Print styles are at the end of `globals.css`; the document's own styles travel with the downloaded file.

## v12.47: your copy (story, photos, place, loan), and a sync fix

- **Sync fix**: `rowHash` hashed every column of a downloaded row, including `user_id`, so editions that came down looked changed here and were sent back, sometimes over a newer edit. It now hashes a fixed list (`HASHED`); add new synced columns there (left out when empty). `oldPulledHash` recognises fingerprints saved by earlier versions.
- `item.copy` (`lib/copy-details.ts`): found, from, why, place, `lent {to,on,due}`, photos. Private everywhere. Syncs as `editions.copy_details` once `supabase/copy-details.sql` is run (same pattern as grades); until then it stays on the device.
- **Photos** (`lib/copy-photos.ts`): up to 6, 1200px, in IndexedDB. The item keeps `idb:` references, loaded only when shown. They never sync; the backup holds them under `photos`, and restoring also fills in photos for copies that are already here. `freshPhotos` keeps the tidy-up from removing pictures not saved yet.
- `components/your-copy.tsx`: panel on the film page, form sheet, "Out on loan" on Profile. Collection has a "Where" filter (on loan, or a storage spot), shown once there is one. Search finds spots, givers and borrowers. CSV export has six new columns.
- `clipText` cuts text without splitting an emoji, which Postgres refuses.

## v12.46: Explore, saved shelves, comparing

- `supabase/explore.sql` (also in `schema.sql`; needs `curated-shelves.sql` first): `explore_shelves(term, following, skip)`, `save_shelf(shelf_id, keep)` (null just asks), `my_saved_shelves()`, table `saved_shelves` (functions only, no direct access). Tested on Postgres 16.
- Explore lists **public** shelves with a title and a film, whose owner has `show_profile` on; visitors without an account see it too. Four shelves per person unless searching or on Following; 24 a page, latest changed first.
- `components/explore.tsx`: `#/explore`, `/following`, `/saved`, and the Home teaser (hidden when there is nothing to show). Saving needs an account and isn't kept on the device. A saved shelf that closes is only counted.
- `lib/compare.ts` + `components/compare.tsx`: on public profiles, worked out on the viewer's device; hidden lists aren't compared. Shared shelves say "You own 7 of 14" and list the rest.
- Not built: reporting a shelf. Needed before the app is opened to the public, since titles and descriptions are free text.

## v12.45: curated shelves

- `lib/curated-shelves.ts` (types, limits, cleaning, merge; tested), `lib/use-curated-shelves.ts` (device storage and sync), `components/curated-shelves.tsx` (cards, owner's page and editor, shared page).
- Up to 50 shelves of 30 films. Keys: `disc-archive:shelves:v1`, `disc-archive:shelves-sync:v1`. In the version 2 backup as `shelves`; restored ones come back private.
- Routes: `#/shelves/<id>` (owner), `#/s/<id>` (shared, no account needed). Listed on Profile, under the ten-film shelf, and (public only) on public profiles.
- Private by default; sharing needs an account and `supabase/curated-shelves.sql`. Without it the app says sharing isn't switched on and keeps shelves on the device.
- `shelfHash` ignores case details, which follow the collection; own photos, prices and notes are never sent. A change on this device wins over one made elsewhere.
- `run()` in the hook waits one microtask first: a page's effect runs before the hook has noted the latest shelves.
- `DisplayShelf` stacks cabinets of ten. Bookend settings and spine design names moved to `lib/bookend-settings.ts` and `lib/spine-designs.ts` so tests can load them.

## v12.44 — taking a case off the shelf, folded bookends

- `components/case-pull.tsx`: a CSS 3D box (spine, cover, edge, lid) that starts exactly over its spine, slides out, then turns to show the cover; reversed to put it back. Used by the cabinet (`display-shelf.tsx`) and the Collection's shelves view (`library-stacks.tsx`). `usePulled()` tracks what is out, so one case can go back while the next comes out. Web Animations API, one transform per frame from `frames()`; reduced motion skips it. The spine print is drawn at shelf size and scaled, so nothing on it jumps.
- `BookendPicker` in `components/bookends.tsx` is a closed `<details>`; it holds the engraving too.
