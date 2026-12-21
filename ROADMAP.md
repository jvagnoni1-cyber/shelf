# Shelf roadmap (ideas, not yet built)

Recorded 20 December 2026. The aim: Shelf is about the **physical copies you
own** (editions, labels, formats, what you paid), not about rating films. That
is what Letterboxd and IMDb don't do well, and what Discogs does for records.

## Foundation: accounts and sync (needed for anything shared)

Today everything lives on one device. Friends, public shelves, comments, lists
and a marketplace all need accounts and a server copy of each collection.
Suggested: Cloudflare D1 (database) plus sign-in on the same Cloudflare
account, keeping the app usable offline and the local copy as the source while
offline. Do this first, then the social features one at a time.

## Order suggested

1. **Collection value**: first version shipped in v12.13 (owner's own
   "Worth now" per edition, estimates from price paid and format averages,
   `#/value` page). v12.14 added a low–high range, condition (new or
   second-hand) and where each edition was bought. Still to do: automatic
   prices from eBay, Amazon and iMusic (see "Automatic prices" below), then
   an average of what all Shelf users paid, by edition and condition.
   - Show "You paid" (sum of prices) beside an "Estimated value".
   - Value needs market prices per *edition*, not per film. Sources to look
     into: eBay sold listings (eBay's API), or prices users enter when they
     sell or buy on Shelf later. Start with "paid" totals and per-format
     averages; add market value once a price source is chosen.
2. **Accounts, sync and public shelves**: a shareable link to your shelf,
   collection and wantlist; follow friends.
3. **User lists** ("Best Criterion horror", "Arrow box sets"): fits the
   collector angle well when lists are of *editions*, not just films.
4. **Edition notes rather than film reviews**: comments on a specific
   release (transfer quality, extras, packaging, region problems). This is
   what collectors actually ask about, and it differs from Letterboxd.
   Keep star ratings personal; don't build a public film-review feed.
5. **News and releases**: Criterion and BFI sales, new 4K / Blu-ray
   announcements, anniversary editions. Most labels publish RSS feeds or
   newsletters; a small Worker job can collect them daily. Best when matched
   to the user: "3 films on your wantlist are in the Criterion sale".
   Check each source's terms before showing its content.
6. **Marketplace** (much later): buying and selling between users brings
   payments, fees, disputes, shipping, tax and fraud handling. Consider
   starting with "for trade / for sale" flags on items and links between
   users before handling money.

## Smaller features (no accounts needed)

- **Wantlist targets**: a "pay up to" price per wanted edition, total for
  the wantlist, and later an alert when eBay prices drop below it.
- **Spending over time**: by month and year from purchase dates, inside the
  private Spending section (hidden unless switched on, as since v12.15).
- **CSV import**: shipped in v12.32.
- **Barcode scanning**: shipped in v12.28 (camera or typed number; your
  scans, then shared scans, then UPCitemdb's free lookup). Later: a bigger
  lookup source (UPCitemdb paid key, or eBay's catalogue by GTIN) for
  Australian releases the free database lacks.
- **Shelf themes**: shipped in v12.16 (The Den, Gallery, Noir, Video Store); v12.17 made the Den regal, replaced Video Store with Neon Room and added custom bookends with an engraved nameplate. More themes and bookend designs can be added (original designs only, no licensed characters).
- **News & sales**: shipped in v12.26 (blu-ray.com, Eureka, Vinegar Syndrome and Via Vision stores). Later: alerts for wantlist titles on sale, more stores (Umbrella, Arrow) if they publish feeds.
- **Spine designs**: shipped in v12.22 (Cinematic, Filmstrip, Original, Archive). Later: per-edition spine photos, more designs.

## TV shows

Needed before a public launch: collectors own season box sets.
- TMDB has TV data (series, seasons, posters, cast), on the same licence.
- Model: a series with seasons; an edition can cover one season, several or
  the complete series.
- The library, search, film page and shelf would need a "TV" type. The
  file budget (Cloudflare's 20,000 files on the free plan) matters for posters:
  about 1,000–2,000 popular series fit, or move posters to R2 storage.

## Before going public

- TMDB's licence used now is personal and non-commercial; a public app needs
  TMDB's commercial terms reviewed (ads, subscriptions or a marketplace count
  as commercial).
- MoviePosterDB links and any label news also need their terms checked.
- Privacy policy and data export/delete once accounts exist.

## Automatic prices: eBay, Amazon, iMusic

Checked 20 December 2026 (from what is publicly known; confirm current terms
when signing up).

- **eBay**: the realistic first source. A free eBay developer account gives
  the Browse API (current listings, with condition new or used, and prices in
  AUD from ebay.com.au). Sold prices, which are what "worth" really means,
  sit in the Marketplace Insights API, which eBay grants only on application.
  Plan: start with current listing prices (low to high of matching listings,
  split by condition), apply for sold data. Needs the key on the server (a
  Worker secret), matching by title, year and format, and caching to stay in
  eBay's call limits.
- **Amazon**: prices come from the Product Advertising API, which needs an
  Amazon Associates (affiliate) account with recent qualifying sales before
  access is granted, and its terms limit storing prices and require links back
  to Amazon. Better suited to "buy new from $X at Amazon" links than to
  valuing a collection.
- **iMusic**: no public price API is known. Scraping its pages would likely
  break its terms; ask iMusic about an affiliate feed instead.
- **Shelf users' own prices** need accounts and a shared catalogue of
  editions (so one user's "Criterion 4K, 2023" matches another's), like
  Discogs releases. Collect price, condition, store and date per purchase;
  show low, median and high once enough people report.

## Accounts (v12.20)

Built: Supabase sign-up/sign-in (email and password), sync across devices, public profiles at `#/@username`, following, and a friends feed on Home. Next: syncing uploaded cover photos (Supabase Storage), password reset emails (needs an email service such as Resend set as Supabase's SMTP), Play Store / App Store listings, and comments, lists and notifications.
