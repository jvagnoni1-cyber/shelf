"use client";

import {
  Bookmark,
  Check,
  CirclePlus,
  Disc3,
  Download,
  ExternalLink,
  Film,
  Grid3X3,
  ArrowRight,
  ChevronLeft,
  Home as HomeIcon,
  Library as LibraryIcon,
  Sparkles,
  UserRound,
  LibraryBig,
  List as ListIcon,
  Pencil,
  Plus,
  ScanBarcode,
  Search,
  Settings,
  Trash2, Share2 } from "lucide-react";
import { FormEvent, createContext, useCallback, useContext, useDeferredValue, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";

import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Pagination, PaginationContent, PaginationItem, PaginationNext, PaginationPrevious } from "@/components/ui/pagination";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { InstallAppButton, InstallBanner } from "@/components/install-app-button";
import { startPwa } from "@/lib/pwa";
import { browserImageStore, packItems, referencedImages, unpackItems } from "@/lib/image-store";
import { FEATURED_FILMS, FILM_LIBRARY, type FilmReference } from "./film-library";
import { canonicalKeyList, canonicalKeyMap, filmKey, normaliseTitle } from "../lib/film-keys";
import { StarRating } from "../components/star-rating";
import { creditIncludes, directorOptions } from "../lib/directors";
import { regionLabel, regionOptions, regionWarning } from "../lib/regions";
import { CONDITIONS, conditionId, conditionLabel, gradeFrom, splitCondition, type ConditionId } from "../lib/conditions";
import { dateText } from "../lib/upcoming";
import { sharePicture } from "../lib/share-picture";
import { reportOn } from "../lib/collection-report";
import { CollectionReportPage } from "../components/collection-report-page";
import { ChipGroup } from "../components/chip-group";
import { FilmField } from "../components/film-field";
import { averageOf, editionKey, editionStars, migrateRatings } from "../lib/edition-ratings";
import { FilmDetail } from "../components/film-detail";
import { countLabel, type DiscItem, type ShelfStatus } from "../lib/shelf-types";
import { PersonDetail } from "../components/person-detail";
import { Accession, DetailBack } from "../components/detail-shared";
import { CollectionValuePage } from "../components/collection-value-page";
import { valueCollection } from "@/lib/collection-value";
import { catalogueNumber, hasPeopleIndex, loadPeopleIndex, posterVariants, searchPeople } from "../lib/people";
import { useFilmCredits } from "../lib/use-credits";
import { BookendPicker, bookendSettingsFrom, DEFAULT_BOOKENDS, type BookendSettings } from "../components/bookends";
import { DisplayShelf, ShelfStats, SHELF_LIMIT, ShelfTeaserSpines, spineStyleFor, type ShelfBook } from "../components/display-shelf";
import { LibraryStacks, type StackBook } from "../components/library-stacks";
import { AccountPanel, initialsOf } from "../components/account-panel";
import { DEFAULT_SPINE_DESIGN, isSpineDesign, type SpineDesign, type SpineFilm } from "../components/movie-spine";
import { ShelfLinkButton, ShelfLinkPanel } from "../components/shelf-link";
import { ShelfAppearance } from "../components/shelf-appearance";
import { NewsPage, NewsTeaser } from "../components/news";
import { ComingSoonPage, ComingSoonTeaser, type UpcomingDisc } from "../components/coming-soon";
import { useNews, type FilmIndex } from "../lib/news";
import { FollowFeed, OwnFollowLine, PeoplePage, PublicProfilePage, type PosterArgs } from "../components/social";
import { ShelfHome } from "../components/shelf-home";
import { DoublesPage, TonightPage } from "../components/tonight";
import { InsurancePage } from "../components/insurance-page";
import { findDoubles, markWatched, ownedFilms, type OwnedFilm } from "../lib/owned-films";
import { CopySheet, LoansPanel } from "../components/your-copy";
import { cleanCopy, fillCopy, isWhere, loansOf, placesOf, type CopyDetails } from "../lib/copy-details";
import { freshPhotos, loadPhotos, storePhotos } from "../lib/copy-photos";
import { imageFileToDataUrl } from "../lib/read-image";
import { AccountPrompt, TrialCount } from "../components/account-prompt";
import { ExplorePage, ExploreTeaser, type ExploreTab } from "../components/explore";
import { CuratedShelfPage, MyShelves, SharedShelfPage } from "../components/curated-shelves";
import { bookFromFilm, filmFromBook, isShelfId, SHELF_LOOKS, type ShelfFilm, type ShelfLook } from "../lib/curated-shelves";
import { useCuratedShelves } from "../lib/use-curated-shelves";
import { PrivacyPanel } from "../components/privacy-choices";
import { shelfCases } from "../lib/shelf-cases";
import { trialRoom } from "../lib/trial";
import { SWITCH_BACKUP_KEY, useCloudAccount } from "../lib/use-cloud-account";
import type { StateRow } from "../lib/cloud-sync";
import { moviePosterDbSearchUrl } from "../lib/poster-search";
import { BarcodeScanner, type ScanChoice } from "../components/barcode-scanner";
import { rememberBarcode, rememberBarcodesLocally } from "../lib/barcode";
import { CsvImport, type PlannedRow } from "../components/csv-import";
import { markWelcomeSeen, Welcome, welcomeSeen, type WelcomeAction } from "../components/welcome";

type ShelfTab = ShelfStatus | "library" | "home";
type ViewMode = "grid" | "list" | "shelves";
type AppRoute = { kind: "tab" } | { kind: "profile" } | { kind: "people" } | { kind: "news" } | { kind: "user"; username: string } | { kind: "shelf" } | { kind: "curated"; id: string } | { kind: "shared"; id: string } | { kind: "explore"; tab: ExploreTab } | { kind: "tonight" } | { kind: "doubles" } | { kind: "insurance" } | { kind: "settings" } | { kind: "value" } | { kind: "report" } | { kind: "soon" } | { kind: "film"; key: string } | { kind: "person"; slug: string };

function parseRoute(hash: string): AppRoute {
  if (/^#\/shelf\/?$/.test(hash)) return { kind: "shelf" };
  const curated = hash.match(/^#\/(shelves|s)\/([A-Za-z0-9]+)\/?$/);
  if (curated && isShelfId(curated[2])) return { kind: curated[1] === "s" ? "shared" : "curated", id: curated[2] };
  const explore = hash.match(/^#\/explore(?:\/(following|saved))?\/?$/);
  if (explore) return { kind: "explore", tab: (explore[1] ?? "all") as ExploreTab };
  const plain = hash.match(/^#\/(tonight|doubles|insurance)\/?$/);
  if (plain) return { kind: plain[1] as "tonight" | "doubles" | "insurance" };
  if (/^#\/profile\/?$/.test(hash)) return { kind: "profile" };
  if (/^#\/people\/?$/.test(hash)) return { kind: "people" };
  if (/^#\/news\/?$/.test(hash)) return { kind: "news" };
  const user = hash.match(/^#\/(?:u\/|@)([A-Za-z0-9_]{3,20})\/?$/);
  if (user) return { kind: "user", username: user[1].toLowerCase() };
  if (/^#\/settings\/?$/.test(hash)) return { kind: "settings" };
  if (/^#\/value\/?$/.test(hash)) return { kind: "value" };
  if (/^#\/coming-soon\/?$/.test(hash)) return { kind: "soon" };
  if (/^#\/report\/?$/.test(hash)) return { kind: "report" };
  const match = hash.match(/^#\/(film|person)\/(.+)$/);
  if (!match) return { kind: "tab" };
  let value: string;
  try {
    value = decodeURIComponent(match[2]);
  } catch {
    return { kind: "tab" };
  }
  return match[1] === "film" ? { kind: "film", key: value } : { kind: "person", slug: value };
}
type RatingMap = Record<string, number>;
// The Home backdrop drifts through up to this many of your posters.
const HERO_WALL_MAX = 48;
const HERO_WALL_MIN = 24;


type DraftItem = {
  status: ShelfStatus;
  title: string;
  year: string;
  director: string;
  genre: string;
  format: string;
  packaging: string;
  edition: string;
  region: string;
  price: string;
  value: string;
  condition: "" | ConditionId;
  source: string;
  date: string;
  notes: string;
  artworkUrl: string;
  cover: string;
  label: string;
  pressingYear: string;
  country: string;
  discCount: string;
  extras: string;
};

type AccessionMark = { kind: "acc" | "cat"; number?: number };

type CatalogueRecord =
  | { kind: "library"; key: string; film: FilmReference }
  | { kind: "item"; key: string; item: DiscItem; shelfNumber?: number };

// The film library's search data and sort orders, worked out once rather than
// on every keystroke (the library has over 10,000 films).
type SearchEntry = { record: CatalogueRecord; title: string; haystack: string };
const titleCollator = new Intl.Collator("en", { sensitivity: "base", numeric: true });
// Shelf groups for the collection's shelves view.
const FORMAT_ORDER = ["Criterion", "4K UHD", "Blu-ray", "DVD", "VHS", "Other formats"];
function formatGroup(item: { format?: string; label?: string }) {
  const style = spineStyleFor(item.format, item.label);
  return style === "criterion" ? "Criterion" : style === "uhd" ? "4K UHD" : style === "bluray" ? "Blu-ray" : style === "dvd" ? "DVD" : style === "vhs" ? "VHS" : "Other formats";
}
const monthFormat = new Intl.DateTimeFormat("en-AU", { month: "long", year: "numeric" });
function stackGroup(item: DiscItem, sort: string): string | undefined {
  if (sort === "az") { const first = item.title.trim().charAt(0).toUpperCase(); return /[A-Z]/.test(first) ? first : "#"; }
  if (sort === "year-old" || sort === "year-new") return item.year ? `${Math.floor(item.year / 10) * 10}s` : "Year unknown";
  if (sort === "director") return item.director || "Director unknown";
  if (sort === "format") return formatGroup(item);
  if (sort === "added") return item.addedAt ? monthFormat.format(item.addedAt) : undefined;
  return undefined;
}
const LIBRARY_SEARCH: SearchEntry[] = FILM_LIBRARY.map((film) => ({
  record: { kind: "library", key: filmKey(film.title, film.year), film },
  title: normaliseTitle(film.title),
  haystack: normaliseTitle(`${film.title} ${film.director} ${film.genre}`),
}));
const LIBRARY_ORDER: Record<string, SearchEntry[]> = {
  az: [...LIBRARY_SEARCH].sort((a, b) => titleCollator.compare((a.record as { film: FilmReference }).film.title, (b.record as { film: FilmReference }).film.title)),
  "year-new": [...LIBRARY_SEARCH].sort((a, b) => (b.record as { film: FilmReference }).film.year - (a.record as { film: FilmReference }).film.year),
  "year-old": [...LIBRARY_SEARCH].sort((a, b) => (a.record as { film: FilmReference }).film.year - (b.record as { film: FilmReference }).film.year),
};

// How well a title answers the search: exact, then starts with it, then a
// word in the title starts with it, then anywhere (director, genre, notes).
function matchRank(title: string, needle: string) {
  if (title === needle || title.replace(/^(the|a|an) /, "") === needle) return 0;
  if (title.startsWith(needle) || title.replace(/^(the|a|an) /, "").startsWith(needle)) return 1;
  if (` ${title}`.includes(` ${needle}`)) return 2;
  return 3;
}

const STORAGE_KEY = "disc-archive:items:v1";
const VIEW_KEY = "disc-archive:view:v1";
const RATINGS_KEY = "disc-archive:ratings:v1";
const TOP_FOUR_KEY = "disc-archive:top-four:v1";
// Up to ten films on the Home shelf. Seeded from the old Top Four the first
// time; the first four are still written to TOP_FOUR_KEY for older versions.
const SHELF_KEY = "disc-archive:shelf:v1";
// New in 12.15: whether the value page shows spending (off unless chosen).
const SPENDING_KEY = "disc-archive:show-spending:v1";
// New in 12.16: the shelf page's style.
const SHELF_THEME_KEY = "disc-archive:shelf-theme:v1";
const SHELF_THEMES = SHELF_LOOKS;
type ShelfTheme = ShelfLook;
const isShelfTheme = (value: unknown): value is ShelfTheme => SHELF_THEMES.some(([id]) => id === value);
const BOOKENDS_KEY = "disc-archive:bookends:v1";
const SPINE_DESIGN_KEY = "disc-archive:spine-design:v1";
const PROFILE_KEY = "disc-archive:profile:v1";
// Shown in Settings; bump with each release so an update is easy to confirm.
const APP_VERSION = "12.49";
const POSTER_CHOICE_KEY = "disc-archive:poster-choice:v1";
const PAGE_SIZE = 30;
const FORMATS = ["All", "4K UHD", "Blu-ray", "DVD", "VHS", "3D Blu-ray", "Box Set"];
const PACKAGINGS = ["All", "Standard", "Steelbook", "Digibook", "Slipcover", "Collector's Edition", "Limited Edition", "Clamshell", "Cardboard sleeve", "Rental case"];
const TAPE_PACKAGINGS = ["Standard", "Clamshell", "Cardboard sleeve", "Rental case", "Collector's Edition", "Limited Edition"];
// Tapes and discs come in different cases. A saved value always stays listed.
function packagingsFor(format: string, current = "") {
  const list = format === "VHS" ? TAPE_PACKAGINGS : PACKAGINGS.filter((value) => value !== "All" && !["Clamshell", "Cardboard sleeve", "Rental case"].includes(value));
  return current && !list.includes(current) ? [...list, current] : list;
}

const COMMON_STORES = ["eBay", "Amazon", "iMusic", "JB Hi-Fi", "Sanity", "Big W", "Kmart", "Umbrella Entertainment", "Imprint (Via Vision)", "Criterion", "Arrow Video", "Second-hand shop", "Market or fair", "Gift"];
// Short form for small stat tiles: $382, $4.2K, $12K.
const compactMoney = new Intl.NumberFormat("en-AU", { style: "currency", currency: "AUD", notation: "compact", maximumFractionDigits: 1 });
const wholeMoney = new Intl.NumberFormat("en-AU", { style: "currency", currency: "AUD", maximumFractionDigits: 0 });
const money = new Intl.NumberFormat("en-AU", {
  style: "currency",
  currency: "AUD",
});

const LIBRARY_BY_KEY = new Map(FILM_LIBRARY.map((film) => [filmKey(film.title, film.year), film]));
const LIBRARY_BY_TITLE = new Map<string, FilmReference[]>();
for (const film of FILM_LIBRARY) {
  const title = normaliseTitle(film.title);
  LIBRARY_BY_TITLE.set(title, [...(LIBRARY_BY_TITLE.get(title) ?? []), film]);
}

function blankDraft(status: ShelfStatus = "owned"): DraftItem {
  return {
    status,
    title: "",
    year: "",
    director: "",
    genre: "",
    format: "Blu-ray",
    packaging: "Standard",
    edition: "",
    region: "",
    price: "",
    value: "",
    condition: "",
    source: "",
    date: "",
    notes: "",
    artworkUrl: "",
    cover: "",
    label: "",
    pressingYear: "",
    country: "",
    discCount: "",
    extras: "",
  };
}

function csvCell(value: string | number | undefined) {
  let text = value === undefined ? "" : String(value);
  if (/^[=+\-@]/.test(text)) text = `'${text}`;
  return `"${text.replace(/"/g, '""')}"`;
}

function uniqueSorted(values: string[]) {
  return Array.from(new Set(values.filter(Boolean))).sort((a, b) => a.localeCompare(b));
}

function itemFromUnknown(value: unknown): DiscItem | null {
  if (!value || typeof value !== "object") return null;
  const raw = value as Record<string, unknown>;
  const status = raw.status === "wanted" ? "wanted" : raw.status === "owned" ? "owned" : null;
  const title = typeof raw.title === "string" ? raw.title.trim() : "";
  if (!status || !title) return null;

  const numericYear = Number(raw.year);
  const numericPrice = Number(raw.price);
  const numericValue = Number(raw.value);

  return {
    id: typeof raw.id === "string" ? raw.id : crypto.randomUUID(),
    status,
    title,
    year: Number.isFinite(numericYear) && numericYear > 1800 ? numericYear : undefined,
    director: typeof raw.director === "string" ? raw.director : "",
    genre: typeof raw.genre === "string" ? raw.genre : "",
    format: typeof raw.format === "string" ? raw.format : "Blu-ray",
    packaging: typeof raw.packaging === "string" ? raw.packaging : "Standard",
    edition: typeof raw.edition === "string" ? raw.edition : "",
    region: typeof raw.region === "string" ? raw.region : "",
    price: Number.isFinite(numericPrice) && numericPrice >= 0 ? numericPrice : undefined,
    value: raw.value !== undefined && raw.value !== null && raw.value !== "" && Number.isFinite(numericValue) && numericValue > 0 ? numericValue : undefined,
    condition: raw.condition === "new" || raw.condition === "used" ? raw.condition : undefined,
    grade: gradeFrom(raw.grade, raw.condition),
    source: typeof raw.source === "string" && raw.source.trim() ? raw.source.trim().slice(0, 60) : undefined,
    date: typeof raw.date === "string" ? raw.date : "",
    notes: typeof raw.notes === "string" ? raw.notes : "",
    label: typeof raw.label === "string" ? raw.label : "",
    pressingYear: typeof raw.pressingYear === "string" ? raw.pressingYear : typeof raw.pressingYear === "number" ? String(raw.pressingYear) : "",
    country: typeof raw.country === "string" ? raw.country : "",
    discCount: typeof raw.discCount === "string" ? raw.discCount : typeof raw.discCount === "number" ? String(raw.discCount) : "",
    extras: typeof raw.extras === "string" ? raw.extras : "",
    artworkUrl: typeof raw.artworkUrl === "string" ? raw.artworkUrl : "",
    cover: typeof raw.cover === "string" && LOCAL_POSTER.test(raw.cover) ? raw.cover : undefined,
    addedAt: typeof raw.addedAt === "number" ? raw.addedAt : Date.now(),
    copy: cleanCopy(raw.copy),
  };
}

// Posters are self-contained: only images bundled under /posters/ and images
// the user uploaded (stored as data URLs with their collection) are shown.
// Links to other sites are ignored, including ones saved by older versions.
const LOCAL_POSTER = /^\/posters\/[a-f0-9]{16}\.(jpg|png|webp)$/;
const UPLOADED_IMAGE = /^data:image\/(webp|jpeg|png);base64,[A-Za-z0-9+/=]+$/;

function isUploadedImage(value?: string) {
  return Boolean(value && UPLOADED_IMAGE.test(value));
}

function localArtwork(value?: string) {
  if (!value) return "";
  if (LOCAL_POSTER.test(value) || isUploadedImage(value)) return value;
  // Older saves stored bundled posters as full addresses on this site.
  try {
    const url = new URL(value);
    if (typeof window !== "undefined" && url.origin === window.location.origin && LOCAL_POSTER.test(url.pathname)) return url.pathname;
  } catch {
    // Not a URL.
  }
  return "";
}

const LIBRARY_ARTWORK = new Map<string, string>();
for (const film of FILM_LIBRARY) {
  const local = localArtwork(film.artworkUrl);
  if (local) LIBRARY_ARTWORK.set(filmKey(film.title, film.year), local);
}

type PosterChoices = Record<string, string>;
const PosterChoiceContext = createContext<PosterChoices>({});

// Uploaded image, then the user's chosen poster, then the given or bundled default.
function resolveArtwork(choices: PosterChoices, title: string, year?: number, artworkUrl?: string, cover?: string) {
  if (isUploadedImage(artworkUrl)) return artworkUrl as string;
  // An edition's own cover choice comes before the film-wide choice.
  const editionCover = localArtwork(cover);
  if (editionCover) return editionCover;
  const key = filmKey(title, year);
  const chosen = localArtwork(choices[key]);
  return chosen || localArtwork(artworkUrl) || LIBRARY_ARTWORK.get(key) || "";
}

function coverPalette(title: string) {
  const palettes = [
    ["#1d3557", "#6f8dad"],
    ["#5c1f2e", "#b65d53"],
    ["#304b35", "#80956f"],
    ["#372a50", "#8d709b"],
    ["#523616", "#bc8a45"],
    ["#183f43", "#559297"],
  ];
  const hash = Array.from(title).reduce((sum, char) => sum + char.charCodeAt(0), 0);
  return palettes[hash % palettes.length];
}

function CoverImage({ title, year, artworkUrl, cover }: { title: string; year?: number; artworkUrl?: string; cover?: string }) {
  const choices = useContext(PosterChoiceContext);
  const source = resolveArtwork(choices, title, year, artworkUrl, cover);
  const [brokenSource, setBrokenSource] = useState("");

  const [from] = coverPalette(title);
  const initials = title
    .replace(/[^a-z0-9 ]/gi, " ")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 3)
    .map((word) => word[0])
    .join("")
    .toUpperCase();

  return (
    <div className="cover-art" style={{ background: from }}>
      {source && source !== brokenSource ? (
        <img
          src={source}
          alt={`${title}${year ? ` (${year})` : ""} artwork`}
          loading="lazy"
          onError={() => setBrokenSource(source)}
        />
      ) : (
        <div className="cover-fallback" aria-hidden="true">
          <span className="cover-kicker">Motion picture</span>
          <strong>{initials || "FILM"}</strong>
          <span className="cover-title">{title}</span>
          <span className="cover-year">{year || "Edition"}</span>
        </div>
      )}
    </div>
  );
}

function FormatBadge({ format }: { format: string }) {
  const slug = format.toLowerCase().replace(/[^a-z0-9]+/g, "-");
  return <span className={`meta-badge format-${slug}`}>{format}</span>;
}

function FilterControls({ tab, genres, directors, genre, setGenre, director, setDirector, format, setFormat, packaging, setPackaging, places, where, setWhere, clear, hasFilters, compact = false }: {
  /** Storage spots, and whether anything is lent; empty hides the filter. */
  places: { id: string; label: string }[];
  where: string;
  setWhere: (value: string) => void;
  tab: ShelfTab;
  genres: string[];
  directors: string[];
  genre: string;
  setGenre: (value: string) => void;
  director: string;
  setDirector: (value: string) => void;
  format: string;
  setFormat: (value: string) => void;
  packaging: string;
  setPackaging: (value: string) => void;
  clear: () => void;
  hasFilters: boolean;
  compact?: boolean;
}) {
  return (
    <div className={compact ? "mobile-filter-controls" : "filter-controls"}>
      <div className="filter-field">
        {!compact && <span className="filter-label">Genre</span>}
        <NativeSelect aria-label="Filter by genre" value={genre} onChange={(event) => setGenre(event.target.value)}>
          <NativeSelectOption value="All">All genres</NativeSelectOption>
          {genres.map((value) => <NativeSelectOption key={value} value={value}>{value}</NativeSelectOption>)}
        </NativeSelect>
      </div>
      <div className="filter-field director-filter">
        {!compact && <span className="filter-label">Director</span>}
        <NativeSelect aria-label="Filter by director" value={director} onChange={(event) => setDirector(event.target.value)}>
          <NativeSelectOption value="All">All directors</NativeSelectOption>
          {directors.map((value) => <NativeSelectOption key={value} value={value}>{value}</NativeSelectOption>)}
        </NativeSelect>
      </div>
      {tab !== "library" && (
        <>
          <div className="filter-field">
            {!compact && <span className="filter-label">Format</span>}
            <NativeSelect aria-label="Filter by format" value={format} onChange={(event) => setFormat(event.target.value)}>
              {FORMATS.map((value) => <NativeSelectOption key={value} value={value}>{value === "All" ? "All formats" : value}</NativeSelectOption>)}
            </NativeSelect>
          </div>
          <div className="filter-field packaging-filter">
            {!compact && <span className="filter-label">Packaging</span>}
            <NativeSelect aria-label="Filter by packaging" value={packaging} onChange={(event) => setPackaging(event.target.value)}>
              {PACKAGINGS.map((value) => <NativeSelectOption key={value} value={value}>{value === "All" ? "All versions" : value}</NativeSelectOption>)}
            </NativeSelect>
          </div>
          {tab === "owned" && places.length > 0 && <div className="filter-field">
            {!compact && <span className="filter-label">Where</span>}
            <NativeSelect aria-label="Filter by where it is" value={where} onChange={(event) => setWhere(event.target.value)}>
              <NativeSelectOption value="All">Anywhere</NativeSelectOption>
              {places.map(({ id, label }) => <NativeSelectOption key={id} value={id}>{label}</NativeSelectOption>)}
            </NativeSelect>
          </div>}
        </>
      )}
      {!compact && (
        <Button className="clear-filters" type="button" variant="outline" size="sm" disabled={!hasFilters} onClick={clear}>Clear filters</Button>
      )}
    </div>
  );
}

function FilmCard({ record, view, owned, wanted, matchedArtworkUrl, accession, rating, inTopFour, onOpen, onOpenFilm, onAdd, onRate, onToggleTopFour }: {
  record: CatalogueRecord;
  accession: AccessionMark;
  view: ViewMode;
  owned?: boolean;
  wanted?: boolean;
  matchedArtworkUrl?: string;
  rating: number;
  inTopFour: boolean;
  onOpen: () => void;
  onOpenFilm: () => void;
  onAdd: (status: ShelfStatus) => void;
  onRate: (value: number) => void;
  onToggleTopFour: () => void;
}) {
  const isLibrary = record.kind === "library";
  const item = record.kind === "item" ? record.item : null;
  const title = isLibrary ? record.film.title : item!.title;
  const year = isLibrary ? record.film.year : item!.year;
  const director = isLibrary ? record.film.director : item!.director;
  const genre = isLibrary ? record.film.genre : item!.genre;
  const artworkUrl = isLibrary ? record.film.artworkUrl : item?.artworkUrl || matchedArtworkUrl;

  return (
    <article className={`film-card ${view === "list" ? "film-card-list" : "film-card-grid"}`}>
      <div className="cover-wrap">
        <button className="cover-button" type="button" onClick={onOpenFilm}><span className="sr-only">Open {title}</span>
          <CoverImage title={title} year={year} artworkUrl={artworkUrl} cover={item?.cover} />
        </button>
        <div className="cover-actions">
          {isLibrary ? (
            <>
              <button type="button" className={owned ? "quick-action active" : "quick-action"} onClick={() => onAdd("owned")} aria-label={`${owned ? "Owned" : "Collect"}: add ${title} to collection`}>
                {owned ? <Check /> : <Plus />}<span>{owned ? "Owned" : "Collect"}</span>
              </button>
              <button type="button" className={wanted ? "quick-action active teal" : "quick-action teal"} onClick={() => onAdd("wanted")} aria-label={`${wanted ? "Wanted" : "Want"}: add ${title} to wantlist`}>
                {wanted ? <Check /> : <Bookmark />}<span>{wanted ? "Wanted" : "Want"}</span>
              </button>
            </>
          ) : (
            <button type="button" className="quick-action edit-action" onClick={onOpen} aria-label={`Edit ${title}`}><Pencil /><span>Edit</span></button>
          )}
        </div>
      </div>
      <div className="film-info">
        <Accession kind={accession.kind} number={accession.number} />
        <button type="button" className="film-title" onClick={onOpenFilm}>{title}</button>
        <p className="film-byline">{year || "Year unknown"}{director ? ` · ${director}` : ""}</p>
        <div className="film-personal-tools">
          {item?.status === "owned" && <StarRating value={rating} onChange={onRate} label={`your ${item.format || "copy"} of ${title}`} />}
          <button type="button" className={inTopFour ? "top-four-toggle selected" : "top-four-toggle"} onClick={onToggleTopFour} aria-pressed={inTopFour} aria-label={`${inTopFour ? "Remove" : "Add"} ${title} ${inTopFour ? "from" : "to"} your shelf`}><LibraryBig aria-hidden="true" /> <span>Shelf</span></button>
        </div>
        <div className="film-meta">
          {item && <FormatBadge format={item.format} />}
          {genre && <span className="meta-badge genre-badge">{genre}</span>}
          {item?.packaging && item.packaging !== "Standard" && <span className="meta-badge neutral-badge">{item.packaging}</span>}
          {item?.region && <span className={regionWarning(item.region) ? "meta-badge region-warning" : "meta-badge neutral-badge"}>{regionLabel(item.region)}</span>}
        </div>
        {item?.edition && <p className="edition-line">{item.edition}</p>}
        {item && (item.label || item.country || item.pressingYear || item.discCount) && <p className="edition-line">{[item.label, item.country, item.pressingYear, item.discCount && countLabel(item)].filter(Boolean).join(" · ")}</p>}
        {item?.status === "owned" && item.copy?.lent && <p className="edition-line lent-line">Lent to {item.copy.lent.to}</p>}
        {item?.notes && <p className="notes-line">{item.notes}</p>}
        {view === "list" && item && (item.price !== undefined || item.value !== undefined) && <p className="price-line">{[item.price !== undefined && `Paid ${money.format(item.price)}${item.condition || item.source ? ` (${[conditionLabel(item).toLowerCase(), item.source].filter(Boolean).join(", ")})` : ""}`, item.value !== undefined && `Worth ${money.format(item.value)}`].filter(Boolean).join(" · ")}</p>}
      </div>
    </article>
  );
}

// Actors, directors and crew whose names match the Library search. The name
// list starts loading at the first letter typed; matches show from three.
function usePeopleSearch(query: string, enabled: boolean) {
  const [ready, setReady] = useState(hasPeopleIndex);
  const active = enabled && query.trim().length >= 3;
  const typing = enabled && query.trim().length >= 1;
  useEffect(() => {
    if (!typing || ready) return;
    let live = true;
    void loadPeopleIndex().then(() => { if (live) setReady(hasPeopleIndex()); });
    return () => { live = false; };
  }, [typing, ready]);
  return useMemo(() => (ready && active ? searchPeople(query) : []), [ready, active, query]);
}

function PeopleMatches({ people, onOpenPerson }: { people: ReturnType<typeof searchPeople>; onOpenPerson: (slug: string) => void }) {
  if (!people.length) return null;
  return (
    <div className="people-matches" aria-label="People">
      <span className="people-matches-label">People</span>
      {people.map((person) => (
        <button type="button" key={person.slug} className="person-chip" onClick={() => onOpenPerson(person.slug)}>
          {person.name} <span>{person.films}</span>
        </button>
      ))}
    </div>
  );
}

// Cover for one edition, chosen from the film's bundled posters. "Film's
// poster" follows whatever the film page is set to.
function EditionCoverPicker({ filmId, value, disabled, onChange }: { filmId: string; value: string; disabled: boolean; onChange: (cover: string) => void }) {
  useFilmCredits(filmId);
  const choices = [LIBRARY_ARTWORK.get(filmId), ...posterVariants(filmId)].filter((path, index, list): path is string => Boolean(path && LOCAL_POSTER.test(path)) && list.indexOf(path) === index);
  if (!choices.length) return null;
  return (
    <div className="form-field edition-cover-field">
      <span className="form-field-label">Cover for this edition</span>
      <div className={disabled ? "poster-choices edition-cover-choices disabled" : "poster-choices edition-cover-choices"} role="radiogroup" aria-label="Cover for this edition">
        <button type="button" role="radio" aria-checked={!value} className={!value ? "poster-choice edition-cover-follow selected" : "poster-choice edition-cover-follow"} onClick={() => onChange("")} disabled={disabled}>
          <span className="edition-cover-follow-art"><Film aria-hidden="true" /></span>
          <span>Film’s poster</span>
        </button>
        {choices.map((path, index) => (
          <button key={path} type="button" role="radio" aria-checked={value === path} className={value === path ? "poster-choice selected" : "poster-choice"} onClick={() => onChange(path)} disabled={disabled}>
            <img src={path} alt="" loading="lazy" />
            <span>{index === 0 ? "Default" : `Alt ${index}`}</span>
          </button>
        ))}
      </div>
      <small>{disabled ? "Your own image is used instead. Remove it to pick one of these." : "Criterion and other edition designs are often among these."}</small>
    </div>
  );
}

function ProfilePoster({ title, year, director, artworkUrl, cover, accession, rating, favourite, onRate, onToggleFavourite, onOpen }: {
  title: string;
  cover?: string;
  accession: AccessionMark;
  year?: number;
  director?: string;
  artworkUrl?: string;
  rating: number;
  favourite: boolean;
  onRate: (value: number) => void;
  onToggleFavourite: () => void;
  onOpen: () => void;
}) {
  return (
    <article className="profile-poster">
      <div className="profile-poster-art">
        <button type="button" className="cover-button" onClick={onOpen}><span className="sr-only">Open {title}</span><CoverImage title={title} year={year} artworkUrl={artworkUrl} cover={cover} /></button>
        <button type="button" className={favourite ? "profile-heart selected" : "profile-heart"} onClick={onToggleFavourite} aria-label={`${favourite ? "Remove" : "Add"} ${title} ${favourite ? "from" : "to"} your shelf`}><LibraryBig aria-hidden="true" /></button>
      </div>
      <Accession kind={accession.kind} number={accession.number} />
      <button type="button" className="film-title" onClick={onOpen}>{title}</button>
      <p className="film-byline">{year || "Year unknown"}{director ? ` · ${director}` : ""}</p>
      <StarRating value={rating} onChange={onRate} label={`your copy of ${title}`} />
    </article>
  );
}

export default function Home() {
  const [items, setItems] = useState<DiscItem[]>([]);
  const [hydrated, setHydrated] = useState(false);
  const [storageError, setStorageError] = useState("");
  const [backupMessage, setBackupMessage] = useState("");
  const canSave = useRef(false);
  const savedSnapshot = useRef<string | null>(null);
  const restoreInput = useRef<HTMLInputElement>(null);
  const [tab, setTab] = useState<ShelfTab>("home");
  const [ratings, setRatings] = useState<RatingMap>({});
  const [shelf, setShelf] = useState<string[]>([]);
  const [posterChoices, setPosterChoices] = useState<PosterChoices>({});
  const [uploadError, setUploadError] = useState("");
  const [profileMessage, setProfileMessage] = useState("");
  const [query, setQuery] = useState("");
  const [genre, setGenre] = useState("All");
  const [director, setDirector] = useState("All");
  const [format, setFormat] = useState("All");
  const [packaging, setPackaging] = useState("All");
  const [where, setWhere] = useState("All");
  const [sort, setSort] = useState("added");
  const [view, setView] = useState<ViewMode>("grid");
  // The page number belongs to one set of filters; changing any filter goes
  // back to page 1.
  const filterSignature = [tab, query, genre, director, format, packaging, where, sort].join("\u0000");
  const [pageState, setPageState] = useState({ page: 1, signature: "" });
  const page = pageState.signature === filterSignature ? pageState.page : 1;
  const setPage = (update: (current: number) => number) => setPageState({ page: update(page), signature: filterSignature });
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState<DraftItem>(() => blankDraft());
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [scanOpen, setScanOpen] = useState(false);
  // The barcode behind the edition being added, remembered when it is saved.
  const [scannedCode, setScannedCode] = useState<string | null>(null);
  // The add form shows only the essentials until "Add details" is opened.
  const [moreOpen, setMoreOpen] = useState(false);
  const [justAdded, setJustAdded] = useState("");
  const [editorRun, setEditorRun] = useState(0); // a fresh film field each time
  const [route, setRoute] = useState<AppRoute>({ kind: "tab" });
  useEffect(() => {
    const sync = () => setRoute(parseRoute(window.location.hash));
    sync();
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, []);
  function openFilm(key: string) {
    window.location.hash = `/film/${encodeURIComponent(key)}`;
    window.scrollTo({ top: 0 });
  }
  function openProfile() {
    window.location.hash = "/profile";
    window.scrollTo({ top: 0 });
  }
  function openPeople() {
    window.location.hash = "/people";
    window.scrollTo({ top: 0 });
  }
  function openUser(username: string) {
    window.location.hash = `/@${username}`;
    window.scrollTo({ top: 0 });
  }
  function openNews() {
    window.location.hash = "/news";
    window.scrollTo({ top: 0 });
  }
  function openShelf() {
    window.location.hash = "/shelf";
    window.scrollTo({ top: 0 });
  }
  function openCurated(id: string) {
    window.location.hash = `/shelves/${id}`;
    window.scrollTo({ top: 0 });
  }
  function openSharedShelf(id: string) {
    window.location.hash = `/s/${id}`;
    window.scrollTo({ top: 0 });
  }
  function openPage(page: "tonight" | "doubles" | "insurance") {
    window.location.hash = `/${page}`;
    window.scrollTo({ top: 0 });
  }
  function openExplore(tab: ExploreTab = "all") {
    window.location.hash = tab === "all" ? "/explore" : `/explore/${tab}`;
    window.scrollTo({ top: 0 });
  }
  function openValue() {
    window.location.hash = "/value";
    window.scrollTo({ top: 0 });
  }
  function openSoon() {
    window.location.hash = "/coming-soon";
    window.scrollTo({ top: 0 });
  }
  function openReport() {
    window.location.hash = "/report";
    window.scrollTo({ top: 0 });
  }
  function openSettings() {
    window.location.hash = "/settings";
    window.scrollTo({ top: 0 });
  }

  /** Settings, scrolled to one of its panels (by its heading's id). */
  function openSettingsAt(headingId: string) {
    openSettings();
    window.setTimeout(() => document.getElementById(headingId)?.closest("section")?.scrollIntoView({ behavior: "smooth", block: "start" }), 200);
  }
  // Trying Shelf without an account: up to TRIAL_LIMIT films (lib/trial.ts).
  const [promptOpen, setPromptOpen] = useState(false);
  const trialRoomNow = useRef(Infinity);
  /** True, with the account prompt shown, when there is no room to add. */
  function needsAccount() {
    if (trialRoomNow.current > 0) return false;
    setPromptOpen(true);
    return true;
  }
  function openSignUp() {
    setPromptOpen(false);
    openSettingsAt("account-title");
  }
  function openPerson(slug: string) {
    window.location.hash = `/person/${encodeURIComponent(slug)}`;
    window.scrollTo({ top: 0 });
  }
  function leaveRoute() {
    window.location.hash = "";
    setRoute({ kind: "tab" });
    window.scrollTo({ top: 0 });
  }
  // Film and person pages belong to the library, so its tab stays lit there;
  // the profile, shelf and value pages belong to the profile button.
  // No tab is lit on those or the settings page, so any tab leads back out.
  const navTab: ShelfTab | "" = route.kind === "tab" ? tab : route.kind === "film" || route.kind === "person" ? "library" : "";
  const onHome = route.kind === "tab" && tab === "home";

  // Register the service worker and listen for installability on first load.
  useEffect(() => { startPwa(); }, []);

  // Saved data is read after the first render so server and browser HTML
  // match. Uploaded images come back from IndexedDB (lib/image-store.ts).
  useEffect(() => {
    let live = true;
    void (async () => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY) || localStorage.getItem("items");
      if (raw) {
        const parsed = JSON.parse(raw);
        if (!Array.isArray(parsed)) throw new Error("Invalid stored collection");
        const unpacked = await unpackItems(parsed, await browserImageStore());
        if (!live) return;
        const restored = unpacked.map(itemFromUnknown);
        if (restored.some((item) => !item)) throw new Error("Unrecognised stored item");
        setItems(restored as DiscItem[]);
        // Images still saved inline (older versions) move to IndexedDB on the
        // first save, which an empty snapshot forces.
        savedSnapshot.current = raw.includes('"data:image/') ? "" : JSON.stringify(restored);
      } else savedSnapshot.current = "[]";
      canSave.current = true;
      setShowSpending(localStorage.getItem(SPENDING_KEY) === "1");
      setPickDay(Math.floor(Date.now() / 86400000));
      const storedTheme = localStorage.getItem(SHELF_THEME_KEY);
      // Video Store (12.16) became Neon Room in 12.17.
      if (storedTheme === "video") setShelfTheme("neon");
      else if (isShelfTheme(storedTheme)) setShelfTheme(storedTheme);
      try { const storedProfile: unknown = JSON.parse(localStorage.getItem(PROFILE_KEY) || "null"); if (storedProfile && typeof storedProfile === "object" && typeof (storedProfile as { name?: unknown }).name === "string") setProfileName((storedProfile as { name: string }).name.slice(0, 40)); } catch { /* Keep the default profile. */ }
      try { setBookends(bookendSettingsFrom(JSON.parse(localStorage.getItem(BOOKENDS_KEY) || "null"))); } catch { /* Keep the default bookends. */ }
      const storedDesign = localStorage.getItem(SPINE_DESIGN_KEY);
      if (isSpineDesign(storedDesign)) setSpineDesign(storedDesign);
      const storedView = localStorage.getItem(VIEW_KEY);
      if (storedView === "list" || storedView === "grid" || storedView === "shelves") setView(storedView);
      const storedRatings: unknown = JSON.parse(localStorage.getItem(RATINGS_KEY) || "{}");
      if (storedRatings && typeof storedRatings === "object" && !Array.isArray(storedRatings)) {
        const isHalfStar = (entry: [string, unknown]): entry is [string, number] => {
          const value = entry[1];
          return typeof value === "number" && value >= 0.5 && value <= 5 && value * 2 === Math.round(value * 2);
        };
        const cleanRatings: RatingMap = canonicalKeyMap(Object.fromEntries(Object.entries(storedRatings).filter(isHalfStar)));
        setRatings(cleanRatings);
      }
      const storedChoices: unknown = JSON.parse(localStorage.getItem(POSTER_CHOICE_KEY) || "{}");
      if (storedChoices && typeof storedChoices === "object" && !Array.isArray(storedChoices)) {
        setPosterChoices(canonicalKeyMap(Object.fromEntries(Object.entries(storedChoices).filter((entry): entry is [string, string] => typeof entry[1] === "string" && LOCAL_POSTER.test(entry[1])))));
      }
      const storedShelf = JSON.parse(localStorage.getItem(SHELF_KEY) || localStorage.getItem(TOP_FOUR_KEY) || "[]");
      if (Array.isArray(storedShelf)) setShelf(canonicalKeyList(storedShelf.filter((value): value is string => typeof value === "string")).slice(0, SHELF_LIMIT));
    } catch {
      if (!live) return;
      canSave.current = false;
      setStorageError("Saved data could not be read. It has been left untouched. Download a backup before restoring or changing anything.");
    } finally {
      if (live) setHydrated(true);
    }
    })();
    return () => { live = false; };
  }, []);

  // Saves run one after another; each writes new images to IndexedDB first,
  // then the collection (with image references) to localStorage.
  const saveQueue = useRef<Promise<void>>(Promise.resolve());
  useEffect(() => {
    if (!hydrated || !canSave.current) return;
    const snapshot = JSON.stringify(items);
    if (snapshot === savedSnapshot.current) return;
    savedSnapshot.current = snapshot;
    const toSave = items;
    saveQueue.current = saveQueue.current.then(async () => {
      const store = await browserImageStore();
      const packed = await packItems(toSave, store);
      try {
        // Retain a separate last-good copy before replacing the main record.
        const previous = localStorage.getItem(STORAGE_KEY);
        if (previous) localStorage.setItem(`${STORAGE_KEY}:recovery`, previous);
        localStorage.setItem(STORAGE_KEY, packed);
        setStorageError("");
        // Drop images nothing points at, keeping any the recovery copy needs.
        if (store) {
          const keep = referencedImages(packed);
          for (const id of [...referencedImages(previous), ...referencedImages(localStorage.getItem(SWITCH_BACKUP_KEY)), ...freshPhotos]) keep.add(id);
          await store.keepOnly(keep).catch(() => undefined);
        }
      } catch {
        if (savedSnapshot.current === snapshot) savedSnapshot.current = "";
        setStorageError("This change could not be saved on this device. Download a backup now before closing or updating the app.");
      }
    });
  }, [hydrated, items]);

  useEffect(() => {
    if (hydrated) { try { localStorage.setItem(VIEW_KEY, view); } catch { /* Optional preference. */ } }
  }, [hydrated, view]);

  useEffect(() => {
    if (!hydrated || !canSave.current) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- Reports a failed write to localStorage.
    try { localStorage.setItem(RATINGS_KEY, JSON.stringify(ratings)); } catch { setStorageError("Your ratings could not be saved on this device. Download a backup before closing the app."); }
  }, [hydrated, ratings]);

  // 12.35: stars rate editions, not films. Film ratings saved before (here,
  // in a backup or from another device's sync) move onto the owned editions.
  useEffect(() => {
    if (!hydrated) return;
    const moved = migrateRatings(ratings, items, filmKey);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- One-off move of old film ratings.
    if (moved !== ratings) setRatings(moved);
  }, [hydrated, ratings, items]);

  useEffect(() => {
    if (!hydrated || !canSave.current) return;
    try {
      localStorage.setItem(SHELF_KEY, JSON.stringify(shelf));
      localStorage.setItem(TOP_FOUR_KEY, JSON.stringify(shelf.slice(0, 4)));
    // eslint-disable-next-line react-hooks/set-state-in-effect -- Reports a failed write to localStorage.
    } catch { setStorageError("Your shelf could not be saved on this device. Download a backup before closing the app."); }
  }, [hydrated, shelf]);

  useEffect(() => {
    if (!hydrated || !canSave.current) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- Reports a failed write to localStorage.
    try { localStorage.setItem(POSTER_CHOICE_KEY, JSON.stringify(posterChoices)); } catch { setStorageError("Your poster choices could not be saved on this device."); }
  }, [hydrated, posterChoices]);

  const ownedItems = useMemo(() => items.filter((item) => item.status === "owned"), [items]);
  const wantedItems = useMemo(() => items.filter((item) => item.status === "wanted"), [items]);
  const [copyId, setCopyId] = useState<string | null>(null);
  const places = useMemo(() => placesOf(items), [items]);
  const anyLent = ownedItems.some((item) => item.copy?.lent);
  const whereOptions = [...(anyLent || where === "lent" ? [{ id: "lent", label: "Out on loan" }] : []), ...places.map((place) => ({ id: `at:${place}`, label: place }))];

  const currentMetadata = useMemo(() => {
    if (tab === "library") return { genres: uniqueSorted(FILM_LIBRARY.map((film) => film.genre)), directors: directorOptions(FILM_LIBRARY.map((film) => film.director)) };
    const source = tab === "home" ? ownedItems : items.filter((item) => item.status === tab);
    return { genres: uniqueSorted(source.map((item) => item.genre)), directors: directorOptions(source.map((item) => item.director)) };
  }, [items, ownedItems, tab]);

  const ownedOrder = useMemo(() => {
    const map = new Map<string, number>();
    [...ownedItems].sort((a, b) => a.addedAt - b.addedAt).forEach((item, index) => map.set(item.id, index + 1));
    return map;
  }, [ownedItems]);

  const searchQuery = useDeferredValue(query);
  const peopleHits = usePeopleSearch(searchQuery, tab === "library" && route.kind === "tab");
  const records = useMemo<CatalogueRecord[]>(() => {
    if (tab === "home") return [];
    const needle = normaliseTitle(searchQuery);
    let entries: SearchEntry[];
    if (tab === "library") {
      // Already in the chosen order, so filtering keeps it sorted.
      entries = (LIBRARY_ORDER[sort] ?? LIBRARY_ORDER.az).filter((entry) => {
        const film = (entry.record as { film: FilmReference }).film;
        if (needle && !entry.haystack.includes(needle)) return false;
        if (genre !== "All" && film.genre !== genre) return false;
        if (director !== "All" && !creditIncludes(film.director, director)) return false;
        return true;
      });
    } else {
      entries = items.filter((item) => {
        if (item.status !== tab) return false;
        if (genre !== "All" && item.genre !== genre) return false;
        if (director !== "All" && !creditIncludes(item.director, director)) return false;
        if (format !== "All" && item.format !== format) return false;
        if (packaging !== "All" && item.packaging !== packaging) return false;
        if (item.status === "owned" && !isWhere(item, where)) return false;
        return true;
      }).map((item) => ({
        record: { kind: "item" as const, key: item.id, item, shelfNumber: item.status === "owned" ? ownedOrder.get(item.id) : undefined },
        title: normaliseTitle(item.title),
        haystack: normaliseTitle([item.title, item.director, item.genre, item.edition, item.notes, ...(item.status === "owned" && item.copy ? [item.copy.place, item.copy.from, item.copy.lent?.to] : [])].filter(Boolean).join(" ")),
      })).filter((entry) => !needle || entry.haystack.includes(needle));
      entries.sort((a, b) => {
        const aItem = (a.record as { item: DiscItem }).item;
        const bItem = (b.record as { item: DiscItem }).item;
        if (sort === "az") return titleCollator.compare(aItem.title, bItem.title);
        if (sort === "year-new") return (bItem.year || 0) - (aItem.year || 0);
        if (sort === "year-old") return (aItem.year || 0) - (bItem.year || 0);
        if (sort === "price") return (bItem.price || 0) - (aItem.price || 0);
        if (sort === "value") return (bItem.value || bItem.price || 0) - (aItem.value || aItem.price || 0);
        if (sort === "director") return titleCollator.compare(aItem.director || "\uffff", bItem.director || "\uffff") || (aItem.year || 0) - (bItem.year || 0) || titleCollator.compare(aItem.title, bItem.title);
        if (sort === "format") return FORMAT_ORDER.indexOf(formatGroup(aItem)) - FORMAT_ORDER.indexOf(formatGroup(bItem)) || titleCollator.compare(aItem.title, bItem.title);
        return (bItem.addedAt || 0) - (aItem.addedAt || 0);
      });
    }
    // While searching, titles that match best come first; the chosen order
    // holds within each group (Array.prototype.sort is stable).
    if (needle) {
      const ranked = entries.map((entry) => ({ entry, rank: matchRank(entry.title, needle) }));
      ranked.sort((a, b) => a.rank - b.rank);
      entries = ranked.map((item) => item.entry);
    }
    return entries.map((entry) => entry.record);
  }, [director, format, genre, items, ownedOrder, packaging, searchQuery, sort, tab, where]);

  const statusByFilm = useMemo(() => {
    const map = new Map<string, Set<ShelfStatus>>();
    items.forEach((item) => {
      const key = filmKey(item.title, item.year);
      if (!map.has(key)) map.set(key, new Set());
      map.get(key)?.add(item.status);
    });
    return map;
  }, [items]);

  const libraryArtworkByFilm = useMemo(() => {
    const map = new Map<string, string>();
    FILM_LIBRARY.forEach((film) => {
      if (film.artworkUrl) map.set(filmKey(film.title, film.year), film.artworkUrl);
    });
    return map;
  }, []);

  const filmReferenceByKey = useMemo(() => {
    const map = new Map<string, FilmReference>();
    FILM_LIBRARY.forEach((film) => map.set(filmKey(film.title, film.year), film));
    items.forEach((item) => {
      const key = filmKey(item.title, item.year);
      if (!map.has(key)) map.set(key, { title: item.title, year: item.year || 0, director: item.director, genre: item.genre, artworkUrl: item.artworkUrl });
    });
    return map;
  }, [items]);

  const shelfFilms = useMemo(() => shelf.map((key) => ({ key, film: filmReferenceByKey.get(key) })).filter((entry): entry is { key: string; film: FilmReference } => Boolean(entry.film)), [shelf, filmReferenceByKey]);
  // Each shelf film shows the owned edition's cover when there is one (an
  // edition with its own cover first), otherwise the film's chosen poster.
  const shelfBookFor = useCallback((key: string, film: FilmReference): ShelfBook => {
    const editions = ownedItems.filter((item) => filmKey(item.title, item.year) === key);
    const edition = editions.find((item) => item.cover || isUploadedImage(item.artworkUrl)) ?? editions[0];
    return {
      key,
      title: film.title,
      year: film.year || undefined,
      director: film.director,
      coverSrc: resolveArtwork(posterChoices, film.title, film.year || undefined, edition?.artworkUrl || film.artworkUrl, edition?.cover),
      format: edition?.format,
      label: edition?.label,
      edition: edition?.edition,
      packaging: edition?.packaging,
      discs: Number(edition?.discCount) || undefined,
      catalogue: edition ? ownedOrder.get(edition.id) : undefined,
    };
  }, [ownedItems, posterChoices, ownedOrder]);
  const shelfBooks = useMemo<ShelfBook[]>(() => shelfFilms.map(({ key, film }) => shelfBookFor(key, film)), [shelfFilms, shelfBookFor]);
  // Owned films not on the shelf yet, newest first: one tap puts them up.
  const shelfCandidates = useMemo<ShelfBook[]>(() => {
    const seen = new Set(shelf);
    const books: ShelfBook[] = [];
    for (const item of [...ownedItems].sort((a, b) => b.addedAt - a.addedAt)) {
      const key = filmKey(item.title, item.year);
      const film = filmReferenceByKey.get(key);
      if (seen.has(key) || !film) continue;
      seen.add(key);
      books.push(shelfBookFor(key, film));
      if (books.length >= 12) break;
    }
    return books;
  }, [ownedItems, shelf, filmReferenceByKey, shelfBookFor]);
  function moveOnShelf(key: string, direction: -1 | 1) {
    setShelf((current) => {
      const index = current.indexOf(key);
      const target = index + direction;
      if (index < 0 || target < 0 || target >= current.length) return current;
      const next = [...current];
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  }
  const [profileName, setProfileName] = useState("");
  const [editingName, setEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState("");
  function saveProfileName(name: string) {
    const clean = name.trim().slice(0, 40);
    setProfileName(clean);
    setEditingName(false);
    try { localStorage.setItem(PROFILE_KEY, JSON.stringify({ name: clean })); } catch { /* Optional preference. */ }
    if (account.user) void account.saveProfile({ display_name: clean }).catch(() => undefined);
  }
  const profileInitials = profileName.split(/\s+/).filter(Boolean).slice(0, 2).map((word) => word[0]?.toUpperCase() ?? "").join("");
  const collectorSince = useMemo(() => {
    const first = Math.min(...ownedItems.map((item) => item.addedAt || Infinity));
    return Number.isFinite(first) ? monthFormat.format(first) : "";
  }, [ownedItems]);
  const collectionBooks = useMemo(() => ownedItems.map((item) => ({ key: item.id, title: item.title, year: item.year, coverSrc: "", format: item.format, label: item.label })), [ownedItems]);
  // A dozen films from the library for Home, changing each day.
  const [pickDay, setPickDay] = useState(0);
  const libraryPicks = useMemo(() => {
    const withArt = FEATURED_FILMS;
    if (!withArt.length) return [];
    const picks: FilmReference[] = [];
    const seen = new Set<number>();
    for (let n = 1; picks.length < 12 && n < 200; n++) {
      const index = Math.abs((pickDay * 7919 + n * 104729) % withArt.length);
      if (seen.has(index)) continue;
      seen.add(index);
      picks.push(withArt[index]);
    }
    return picks;
  }, [pickDay]);
  const recentOwned = useMemo(() => [...ownedItems].sort((a, b) => b.addedAt - a.addedAt).slice(0, 6), [ownedItems]);
  // Posters for the dimmed wall behind the Home headline: shelf films first, then
  // recent additions, only films that already have artwork.
  const heroWall = useMemo(() => {
    const seen = new Set<string>();
    const wall: { key: string; title: string; year?: number; artworkUrl: string }[] = [];
    const add = (key: string, title: string, year: number | undefined, artworkUrl?: string) => {
      if (!artworkUrl || seen.has(key) || wall.length >= HERO_WALL_MAX) return;
      seen.add(key);
      wall.push({ key, title, year, artworkUrl });
    };
    shelfFilms.forEach(({ key, film }) => add(key, film.title, film.year || undefined, isUploadedImage(film.artworkUrl) ? film.artworkUrl : libraryArtworkByFilm.get(key)));
    [...ownedItems].sort((a, b) => b.addedAt - a.addedAt).forEach((item) => {
      const key = filmKey(item.title, item.year);
      add(key, item.title, item.year, isUploadedImage(item.artworkUrl) ? item.artworkUrl : libraryArtworkByFilm.get(key));
    });
    // A new or small collection still gets a full wall, from the film library.
    const withArt = FILM_LIBRARY.filter((film) => film.artworkUrl);
    // Topped up to whole rows of six so the drifting wall loops cleanly.
    const target = Math.max(HERO_WALL_MIN, Math.ceil(wall.length / 6) * 6);
    const step = Math.max(1, Math.floor(withArt.length / (HERO_WALL_MIN * 2)));
    for (let index = 0; index < withArt.length && wall.length < target; index += step) {
      const film = withArt[index];
      add(filmKey(film.title, film.year), film.title, film.year || undefined, film.artworkUrl);
    }
    return wall.slice(0, Math.floor(wall.length / 6) * 6 || wall.length);
  }, [shelfFilms, ownedItems, libraryArtworkByFilm]);
  const ratedValues = useMemo(() => editionStars(ratings, ownedItems.map((item) => item.id)), [ratings, ownedItems]);
  const personalAverage = averageOf(ratedValues);
  const collectionValue = useMemo(() => valueCollection(items), [items]);
  const collectionReport = useMemo(() => reportOn(items, (id) => ratings[editionKey(id)] || 0), [items, ratings]);
  const [showSpending, setShowSpending] = useState(false);
  const [shelfTheme, setShelfTheme] = useState<ShelfTheme>("den");
  function chooseShelfTheme(theme: ShelfTheme) {
    setShelfTheme(theme);
    try { localStorage.setItem(SHELF_THEME_KEY, theme); } catch { /* Optional preference. */ }
  }
  const [bookends, setBookends] = useState<BookendSettings>(DEFAULT_BOOKENDS);
  // How cases look on every shelf (Settings → Shelf appearance).
  const [spineDesign, setSpineDesign] = useState<SpineDesign>(DEFAULT_SPINE_DESIGN);
  function chooseSpineDesign(design: SpineDesign) {
    setSpineDesign(design);
    try { localStorage.setItem(SPINE_DESIGN_KEY, design); } catch { /* Optional preference. */ }
  }
  function changeBookends(change: Partial<BookendSettings>) {
    setBookends((current) => {
      const next = bookendSettingsFrom({ ...current, ...change });
      try { localStorage.setItem(BOOKENDS_KEY, JSON.stringify(next)); } catch { /* Optional preference. */ }
      return next;
    });
  }
  function toggleSpending() {
    setShowSpending((current) => {
      try { localStorage.setItem(SPENDING_KEY, current ? "0" : "1"); } catch { /* Optional preference. */ }
      return !current;
    });
  }
  // Suggestions for "Bought from": stores already used, then common ones.
  const storeOptions = useMemo(() => uniqueSorted([...items.map((item) => item.source ?? ""), ...COMMON_STORES]), [items]);

  const pageCount = tab === "library" ? Math.max(1, Math.ceil(records.length / PAGE_SIZE)) : 1;
  const visibleRecords = tab === "library" ? records.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE) : records;
  // Shelves are for the collection only; elsewhere that choice shows the grid.
  const shownView: ViewMode = view === "shelves" && tab !== "owned" ? "grid" : view;
  const stackBooks = useMemo<StackBook[]>(() => shownView !== "shelves" ? [] : visibleRecords.flatMap((record) => {
    if (record.kind !== "item") return [];
    const item = record.item;
    const key = filmKey(item.title, item.year);
    return [{ id: item.id, key, title: item.title, year: item.year, director: item.director, format: item.format, label: item.label, edition: item.edition,
      packaging: item.packaging, discs: Number(item.discCount) || undefined, catalogue: ownedOrder.get(item.id) ?? catalogueNumber(key),
      coverSrc: resolveArtwork(posterChoices, item.title, item.year, item.artworkUrl || libraryArtworkByFilm.get(key), item.cover),
      group: query.trim() ? undefined : stackGroup(item, sort) }];
  }), [shownView, visibleRecords, posterChoices, libraryArtworkByFilm, sort, query, ownedOrder]);
  // Settings previews: a few of the person's own editions, a mix of formats
  // where there is one; a sample of well-known films for an empty collection.
  const appearanceFilms = useMemo<SpineFilm[]>(() => {
    if (route.kind !== "settings") return [];
    const toFilm = (item: DiscItem): SpineFilm => {
      const key = filmKey(item.title, item.year);
      return { id: item.id, key, title: item.title, year: item.year, format: item.format, label: item.label, packaging: item.packaging, edition: item.edition,
        discs: Number(item.discCount) || undefined, catalogue: ownedOrder.get(item.id),
        coverSrc: resolveArtwork(posterChoices, item.title, item.year, item.artworkUrl || libraryArtworkByFilm.get(key), item.cover) };
    };
    const newest = [...ownedItems].sort((a, b) => b.addedAt - a.addedAt);
    const picked: DiscItem[] = [];
    const kinds = [/criterion/i, /4k|uhd/i, /blu/i, /dvd/i, /vhs/i, /steel/i];
    for (const kind of kinds) {
      const found = newest.find((item) => !picked.includes(item) && kind.test(`${item.label} ${item.format} ${item.packaging}`));
      if (found) picked.push(found);
    }
    for (const item of newest) { if (picked.length >= 7) break; if (!picked.includes(item)) picked.push(item); }
    if (picked.length >= 4) return picked.slice(0, 7).map(toFilm);
    const formats = ["Blu-ray", "4K UHD", "DVD", "Blu-ray", "VHS", "4K UHD", "DVD"];
    return [...picked.map(toFilm), ...FEATURED_FILMS.slice(0, 7 - picked.length).map((film, index) => {
      const key = filmKey(film.title, film.year || undefined);
      return { id: `sample-${key}`, key, title: film.title, year: film.year || undefined, format: formats[index], label: index === 3 ? "Criterion" : undefined, catalogue: index + 1,
        coverSrc: resolveArtwork(posterChoices, film.title, film.year || undefined, film.artworkUrl) };
    })];
  }, [route.kind, ownedItems, ownedOrder, posterChoices, libraryArtworkByFilm]);
  // News & sales: fetched only for the News page and Home.
  const news = useNews(route.kind === "news" || route.kind === "soon" || (route.kind === "tab" && tab === "home"));
  const newsIndex = useMemo<FilmIndex>(() => {
    const index: FilmIndex = new Map();
    for (const item of items) {
      const title = normaliseTitle(item.title);
      const entry = index.get(title) ?? { years: new Set<number>(), status: item.status === "owned" ? "owned" as const : "wanted" as const };
      if (item.year) entry.years.add(item.year);
      if (item.status === "owned") entry.status = "owned";
      index.set(title, entry);
    }
    return index;
  }, [items]);
  const upcoming = useMemo<UpcomingDisc[] | null>(() => news.upcoming && news.upcoming.map((disc) => {
    const title = normaliseTitle(disc.title);
    // Sources can disagree on a film's year by one.
    const near = (year: number) => !disc.year || Math.abs(year - disc.year) <= 1;
    const film = (LIBRARY_BY_TITLE.get(title) ?? LIBRARY_BY_TITLE.get(title.replace(/^the /, "")))?.find((entry) => near(entry.year));
    const own = newsIndex.get(title);
    return { ...disc, mine: own && (!own.years.size || [...own.years].some(near)) ? own.status : undefined, filmKey: film && filmKey(film.title, film.year) };
  }), [news.upcoming, newsIndex]);
  const upcomingCover = (disc: UpcomingDisc) => <CoverImage title={disc.title} year={disc.year} artworkUrl={disc.filmKey ? libraryArtworkByFilm.get(disc.filmKey) : undefined} />;
  const newsLabels = useMemo(() => new Set(ownedItems.map((item) => (item.label || "").trim().toLowerCase()).filter(Boolean)), [ownedItems]);
  const hasFilters = Boolean(query || genre !== "All" || director !== "All" || format !== "All" || packaging !== "All" || (tab === "owned" && where !== "All"));

  function clearFilters() {
    setQuery("");
    setGenre("All");
    setDirector("All");
    setFormat("All");
    setPackaging("All");
    setWhere("All");
  }

  function changeTab(value: string) {
    const next = value as ShelfTab;
    if (route.kind !== "tab") leaveRoute();
    setTab(next);
    setGenre("All");
    setDirector("All");
    setFormat("All");
    setPackaging("All");
    setWhere("All");
    setSort(next === "library" ? "az" : "added");
    setProfileMessage("");
  }

  function updateRating(key: string, value: number) {
    setRatings((current) => {
      if (!value) {
        const next = { ...current };
        delete next[key];
        return next;
      }
      return { ...current, [key]: value };
    });
  }

  function forgetEditionRatings(ids: string[]) {
    setRatings((current) => {
      const keys = ids.map(editionKey).filter((key) => key in current);
      if (!keys.length) return current;
      const next = { ...current };
      for (const key of keys) delete next[key];
      return next;
    });
  }

  function toggleShelf(key: string) {
    setShelf((current) => {
      if (current.includes(key)) {
        setProfileMessage("Taken off your shelf.");
        return current.filter((entry) => entry !== key);
      }
      if (current.length >= SHELF_LIMIT) {
        setProfileMessage(`Your shelf is full at ${SHELF_LIMIT}. Take one off before adding another.`);
        return current;
      }
      setProfileMessage("Added to your shelf.");
      return [...current, key];
    });
  }

  const draftKey = draft.title.trim() ? filmKey(draft.title.trim(), Number(draft.year) || undefined) : "";
  const draftFilm = editorOpen && draftKey ? LIBRARY_BY_KEY.get(draftKey) : undefined;
  const owns = editorOpen && draftKey ? items.filter((item) => item.id !== editingId && item.status === "owned" && filmKey(item.title, item.year) === draftKey) : [];
  const draftNote = owns.length ? `You already own this on ${[...new Set(owns.map((item) => item.format))].join(", ")}.` : undefined;
  // What a scan or an earlier edit filled in under the fold.
  const draftExtras = [draft.packaging !== "Standard" && draft.packaging, draft.label, draft.edition, draft.region && regionLabel(draft.region)].filter(Boolean).join(" · ");

  function openScanner() {
    if (needsAccount()) return;
    setEditorOpen(false);
    setScanOpen(true);
  }

  function chooseScanned(choice: ScanChoice<FilmReference>) {
    const { film, edition } = choice;
    setScanOpen(false);
    if (needsAccount()) return;
    setEditingId(null);
    setMoreOpen(false);
    setEditorRun((run) => run + 1);
    setScannedCode(choice.code);
    setDraft({
      ...blankDraft(choice.status),
      title: film?.title ?? edition.title,
      year: film ? String(film.year) : edition.year ? String(edition.year) : "",
      director: film?.director ?? "",
      genre: film?.genre ?? "",
      format: FORMATS.includes(edition.format) ? edition.format : "Blu-ray",
      packaging: PACKAGINGS.includes(edition.packaging) ? edition.packaging : "Standard",
      edition: edition.edition,
      label: edition.label,
    });
    setEditorOpen(true);
  }

  function scannedAlready(film: FilmReference, format: string) {
    const key = filmKey(film.title, film.year);
    const same = items.filter((item) => item.format === format && filmKey(item.title, item.year) === key);
    return same.some((item) => item.status === "owned") ? "owned" as const : same.length ? "wanted" as const : undefined;
  }

  // People add a pile at a time: start with the format they last added.
  function lastFormat() {
    return items[0] && FORMATS.includes(items[0].format) ? items[0].format : "Blu-ray";
  }

  function chooseFormat(format: string) {
    setDraft((current) => ({
      ...current,
      format,
      // A region or case that doesn't exist on the new format goes.
      region: regionOptions(format).some((option) => option.value === current.region) ? current.region : "",
      packaging: packagingsFor(format).includes(current.packaging) ? current.packaging : "Standard",
    }));
  }

  const [sharingShelf, setSharingShelf] = useState(false);
  const [shareMessage, setShareMessage] = useState("");
  async function shareShelf() {
    setSharingShelf(true);
    setShareMessage("");
    try {
      const { shelfImage } = await import("../lib/shelf-image");
      setShareMessage(await sharePicture(await shelfImage({ books: shelfBooks, design: spineDesign, bookends, theme: shelfTheme, name: account.profile?.display_name || profileName || "" }), "my-shelf.png"));
    } catch {
      setShareMessage("The picture could not be made. Please try again.");
    } finally {
      setSharingShelf(false);
    }
  }

  function openBlankEditor() {
    if (needsAccount()) return;
    setMoreOpen(false);
    setScannedCode(null);
    setEditingId(null);
    setDraft({ ...blankDraft(tab === "wanted" ? "wanted" : "owned"), format: lastFormat() });
    setEditorRun((run) => run + 1);
    setEditorOpen(true);
  }

  function openLibraryEditor(film: FilmReference, status: ShelfStatus) {
    const existing = items.find((item) => item.status === status && filmKey(item.title, item.year) === filmKey(film.title, film.year));
    if (existing) {
      openItemEditor(existing);
      return;
    }
    if (needsAccount()) return;
    setEditingId(null);
    setMoreOpen(false);
    setScannedCode(null);
    setEditorRun((run) => run + 1);
    setDraft({ ...blankDraft(status), format: lastFormat(), title: film.title, year: String(film.year), director: film.director, genre: film.genre, artworkUrl: "" });
    setEditorOpen(true);
  }

  /** The wantlist form for a disc from Coming soon, with what is known of it. */
  function wantUpcoming(disc: UpcomingDisc) {
    const film = disc.filmKey ? LIBRARY_BY_KEY.get(disc.filmKey) : undefined;
    if (needsAccount()) return;
    setEditingId(null);
    setMoreOpen(true);
    setScannedCode(null);
    setEditorRun((run) => run + 1);
    setDraft({ ...blankDraft("wanted"), format: disc.uhd ? "4K UHD" : "Blu-ray", title: film?.title ?? disc.title, year: String(film?.year ?? disc.year ?? ""), director: film?.director ?? "", genre: film?.genre ?? "", label: disc.label, notes: `Due ${dateText(disc)}${disc.when.length > 4 ? ` ${disc.when.slice(0, 4)}` : ""}` });
    setEditorOpen(true);
  }

  function openItemEditor(item: DiscItem) {
    setScannedCode(null);
    setEditingId(item.id);
    setMoreOpen(true);
    setEditorRun((run) => run + 1);
    setDraft({
      status: item.status,
      title: item.title,
      year: item.year ? String(item.year) : "",
      director: item.director,
      genre: item.genre,
      format: item.format,
      packaging: item.packaging,
      edition: item.edition,
      region: item.region,
      price: item.price !== undefined ? String(item.price) : "",
      value: item.value !== undefined ? String(item.value) : "",
      condition: conditionId(item),
      source: item.source ?? "",
      date: item.date,
      notes: item.notes,
      label: item.label,
      pressingYear: item.pressingYear,
      country: item.country,
      discCount: item.discCount,
      extras: item.extras,
      artworkUrl: isUploadedImage(item.artworkUrl) ? item.artworkUrl : "",
      cover: item.cover && LOCAL_POSTER.test(item.cover) ? item.cover : "",
    });
    setEditorOpen(true);
  }

  function saveItem(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const title = draft.title.trim();
    if (!title) return;
    const next = ((event.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null)?.value;
    const existing = editingId ? items.find((item) => item.id === editingId) : undefined;
    if (!existing && needsAccount()) return;
    const yearValue = Number(draft.year);
    // Director and genre are tucked away when adding, so the library fills them.
    const known = existing ? undefined : LIBRARY_BY_KEY.get(filmKey(title, yearValue || undefined));
    const priceValue = Number(draft.price);
    const worthValue = Number(draft.value);
    const item: DiscItem = {
      id: existing?.id || crypto.randomUUID(),
      status: draft.status,
      title,
      year: Number.isFinite(yearValue) && yearValue > 1800 ? yearValue : undefined,
      director: draft.director.trim() || known?.director || "",
      genre: draft.genre.trim() || known?.genre || "",
      format: draft.format,
      packaging: draft.packaging,
      edition: draft.edition.trim(),
      region: draft.region,
      price: draft.status === "owned" && draft.price !== "" && Number.isFinite(priceValue) ? priceValue : undefined,
      value: draft.status === "owned" && draft.value !== "" && Number.isFinite(worthValue) && worthValue > 0 ? worthValue : undefined,
      ...(draft.status === "owned" ? splitCondition(draft.condition) : {}),
      source: draft.status === "owned" && draft.source.trim() ? draft.source.trim().slice(0, 60) : undefined,
      date: draft.status === "owned" ? draft.date : "",
      notes: draft.notes.trim(),
      label: draft.label.trim(),
      pressingYear: draft.pressingYear.trim(),
      country: draft.country.trim(),
      discCount: draft.discCount.trim(),
      extras: draft.extras.trim(),
      artworkUrl: isUploadedImage(draft.artworkUrl) ? draft.artworkUrl : "",
      cover: draft.cover && LOCAL_POSTER.test(draft.cover) ? draft.cover : undefined,
      addedAt: existing?.addedAt || Date.now(),
      copy: existing?.copy,
    };
    setItems((current) => existing ? current.map((entry) => entry.id === existing.id ? item : entry) : [item, ...current]);
    // What the person saved for a scanned barcode is what it means from now on.
    if (scannedCode && !existing) void rememberBarcode(scannedCode, { title: item.title, year: item.year, format: item.format, packaging: item.packaging, edition: item.edition, label: item.label }, Boolean(me));
    setScannedCode(null);
    // That was the last one: straight to the prompt, not another empty form.
    if (next && !existing && trialRoomNow.current <= 1) {
      setEditorOpen(false);
      setPromptOpen(true);
      return;
    }
    if (next === "add-next") {
      setDraft({ ...blankDraft(item.status), format: item.format });
      setMoreOpen(false);
      setEditorRun((run) => run + 1);
      setJustAdded(item.title);
      return;
    }
    setEditorOpen(false);
    if (next === "scan-next") openScanner();
  }

  function importRows(rows: PlannedRow<FilmReference>[]) {
    const now = Date.now();
    const made: DiscItem[] = rows.map(({ row, film, status }, index) => ({
      id: crypto.randomUUID(),
      status,
      title: film?.title ?? row.title,
      year: film?.year ?? row.year,
      director: film?.director ?? row.director,
      genre: film?.genre ?? row.genre,
      format: FORMATS.includes(row.format) ? row.format : "Blu-ray",
      packaging: PACKAGINGS.includes(row.packaging) ? row.packaging : "Standard",
      edition: row.edition,
      region: row.region,
      price: row.price,
      value: status === "owned" ? row.value : undefined,
      ...(status === "owned" ? splitCondition(row.condition) : {}),
      source: status === "owned" && row.source ? row.source : undefined,
      date: status === "owned" ? row.date : "",
      notes: row.notes,
      artworkUrl: "",
      label: row.label,
      pressingYear: row.pressingYear,
      country: row.country,
      discCount: row.discs,
      extras: row.extras,
      // Keeps the file's order when sorted by date added.
      addedAt: now - index,
    }));
    setItems((current) => [...made, ...current]);
    const newRatings = rows.flatMap(({ row }, index) => row.rating && made[index].status === "owned" ? [[editionKey(made[index].id), row.rating] as const] : []);
    if (newRatings.length) setRatings((current) => ({ ...Object.fromEntries(newRatings), ...current }));
    rememberBarcodesLocally(rows.flatMap(({ row }, index) => row.barcode ? [{ code: row.barcode, edition: { title: made[index].title, year: made[index].year, format: made[index].format, packaging: made[index].packaging, edition: made[index].edition, label: made[index].label } }] : []));
    return made.map((item) => item.id);
  }

  function undoImport(ids: string[]) {
    const gone = new Set(ids);
    setItems((current) => current.filter((item) => !gone.has(item.id)));
    forgetEditionRatings(ids);
  }

  // A copy's story, photos, place and loan (components/your-copy.tsx).
  async function saveCopy(id: string, copy: CopyDetails | undefined) {
    const photos = copy?.photos ? await storePhotos(copy.photos) : undefined;
    setItems((current) => current.map((item) => item.id === id ? { ...item, copy: cleanCopy({ ...copy, photos }) } : item));
  }
  function setWatched(key: string, watched: string | undefined) {
    setItems((current) => markWatched(current, key, watched));
  }
  function returned(id: string) {
    setItems((current) => current.map((item) => item.id === id ? { ...item, copy: cleanCopy({ ...item.copy, lent: undefined }) } : item));
  }

  function deleteItem() {
    if (!editingId) return;
    setItems((current) => current.filter((item) => item.id !== editingId));
    forgetEditionRatings([editingId]);
    setDeleteOpen(false);
    setEditorOpen(false);
  }

  function exportCollection(status: ShelfStatus = "owned") {
    const rows = [...(status === "wanted" ? wantedItems : ownedItems)].sort((a, b) => a.addedAt - b.addedAt);
    if (!rows.length) return;

    const headings = ["Shelf #", "Title", "Year", "Director", "Genre", ...(status === "owned" ? ["Edition rating"] : []), "Format", "Packaging", "Edition", "Region", "Label", "Country", "Pressing year", "Discs", "Special features", status === "wanted" ? "Target price (AUD)" : "Price paid (AUD)", ...(status === "owned" ? ["Worth now (AUD)", "Condition", "Bought from", "Where found", "Given by", "Why kept", "Stored at", "Lent to", "Lent on", "Watched", "Films in the box"] : []), status === "wanted" ? "Date" : "Date bought", "Notes", "Cover"];
    const values = rows.map((item, index) => [
      index + 1,
      item.title,
      item.year,
      item.director,
      item.genre,
      ...(status === "owned" ? [ratings[editionKey(item.id)]] : []),
      item.format,
      item.packaging,
      item.edition,
      item.region,
      item.label,
      item.country,
      item.pressingYear,
      item.discCount,
      item.extras,
      item.price,
      ...(status === "owned" ? [item.value, conditionLabel(item), item.source, item.copy?.found, item.copy?.from, item.copy?.why, item.copy?.place, item.copy?.lent?.to, item.copy?.lent?.on, item.copy?.watched, item.copy?.films?.map((film) => film.title).join("; ")] : []),
      item.date,
      item.notes,
      isUploadedImage(item.artworkUrl) ? "Uploaded image" : "",
    ]);
    const csv = [headings, ...values].map((row) => row.map(csvCell).join(",")).join("\r\n");
    const url = URL.createObjectURL(new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `shelf-${status === "wanted" ? "wantlist" : "collection"}-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  async function downloadBackup() {
    let unreadableData: string | null = null;
    try { if (!canSave.current) unreadableData = localStorage.getItem(STORAGE_KEY) || localStorage.getItem("items"); } catch {}
    // Photos of copies are kept apart from the items; put them in the file.
    const photos = Object.fromEntries(await loadPhotos(items.flatMap((item) => item.copy?.photos ?? [])));
    const data = { app: "disc-archive", version: 2, exportedAt: new Date().toISOString(), items, ratings, topFour: shelf.slice(0, 4), shelf, shelves: curated.shelves, photos, posterChoices, unreadableData };
    const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `shelf-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(link); link.click(); link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  async function restoreBackup(file: File) {
    try {
      if (file.size > 300 * 1024 * 1024) throw new Error("Backup exceeds 300 MB.");
      const data = JSON.parse(await file.text());
      const records = Array.isArray(data) ? data : data.app === "disc-archive" && (data.version === 1 || data.version === 2) ? data.items : null;
      if (!Array.isArray(records)) throw new Error("Choose a Shelf JSON backup.");
      const restored = records.map(itemFromUnknown);
      if (restored.some((item) => !item)) throw new Error("The backup contains invalid entries. Nothing was imported.");
      if (!canSave.current) throw new Error("Existing saved data needs recovery first; it has not been overwritten.");
      const merged = new Map(items.map((item) => [item.id, item]));
      let added = 0;
      const pictures: Record<string, unknown> = !Array.isArray(data) && data.photos && typeof data.photos === "object" ? data.photos : {};
      let photosBack = 0;
      for (const item of restored as DiscItem[]) {
        // Its photos, where the file has them (as pictures, not references).
        const saved = cleanCopy({ ...item.copy, photos: item.copy?.photos?.flatMap((ref) => typeof pictures[ref] === "string" ? [pictures[ref]] : isUploadedImage(ref) ? [ref] : []) });
        const here = merged.get(item.id);
        // Already here, perhaps from the account: only what it lacks is added.
        const copy = here ? fillCopy(here.copy, saved) : saved;
        if (here && copy === here.copy) continue;
        const photos = copy?.photos ? await storePhotos(copy.photos) : undefined;
        photosBack += photos?.length ?? 0;
        merged.set(item.id, { ...(here ?? item), copy: cleanCopy({ ...copy, photos }) });
        if (!here) added++;
      }
      setItems(Array.from(merged.values()));
      if (!Array.isArray(data) && data.version === 2) {
        if (data.ratings && typeof data.ratings === "object" && !Array.isArray(data.ratings)) {
          setRatings((current) => ({ ...canonicalKeyMap(data.ratings as RatingMap), ...current }));
        }
        if (data.posterChoices && typeof data.posterChoices === "object" && !Array.isArray(data.posterChoices)) {
          const restoredChoices = Object.fromEntries(Object.entries(data.posterChoices as Record<string, unknown>).filter((entry): entry is [string, string] => typeof entry[1] === "string" && LOCAL_POSTER.test(entry[1])));
          setPosterChoices((current) => ({ ...canonicalKeyMap(restoredChoices), ...current }));
        }
        const restoredShelf = Array.isArray(data.shelf) ? data.shelf : data.topFour;
        if (Array.isArray(restoredShelf) && !shelf.length) setShelf(canonicalKeyList(restoredShelf.filter((value: unknown): value is string => typeof value === "string")).slice(0, SHELF_LIMIT));
      }
      const shelvesBack = Array.isArray(data) ? 0 : curated.restore(data.shelves);
      setBackupMessage(`Restored ${added} entries${shelvesBack ? ` and ${shelvesBack} curated ${shelvesBack === 1 ? "shelf, set" : "shelves, set"} to private` : ""}${photosBack ? `, with ${photosBack} photo${photosBack === 1 ? "" : "s"}` : ""}. Existing entries were kept.`);
    } catch (error) {
      setBackupMessage(error instanceof Error ? error.message : "Unable to restore this backup.");
    }
  }

  // Accounts: this device's data syncs with the signed-in account.
  const cloudState = useMemo<StateRow>(() => ({ shelf, ratings, shelf_theme: shelfTheme, bookends: { ...bookends, spineDesign, cases: shelfCases(shelfBooks) } as unknown as Record<string, unknown>, poster_choices: posterChoices }), [shelf, ratings, shelfTheme, bookends, spineDesign, posterChoices, shelfBooks]);
  const applyCloudState = useCallback((state: StateRow) => {
    if (Array.isArray(state.shelf)) setShelf(canonicalKeyList(state.shelf.filter((value): value is string => typeof value === "string")).slice(0, SHELF_LIMIT));
    if (state.ratings && typeof state.ratings === "object") setRatings(canonicalKeyMap(Object.fromEntries(Object.entries(state.ratings).filter((entry): entry is [string, number] => typeof entry[1] === "number" && entry[1] >= 0.5 && entry[1] <= 5 && entry[1] * 2 === Math.round(entry[1] * 2)))));
    const theme = state.shelf_theme === "video" ? "neon" : state.shelf_theme;
    if (isShelfTheme(theme)) { setShelfTheme(theme); try { localStorage.setItem(SHELF_THEME_KEY, theme); } catch { /* Optional preference. */ } }
    const nextDesign = state.bookends?.spineDesign;
    if (isSpineDesign(nextDesign)) { setSpineDesign(nextDesign); try { localStorage.setItem(SPINE_DESIGN_KEY, nextDesign); } catch { /* Optional preference. */ } }
    const nextBookends = bookendSettingsFrom(state.bookends);
    setBookends(nextBookends);
    try { localStorage.setItem(BOOKENDS_KEY, JSON.stringify(nextBookends)); } catch { /* Optional preference. */ }
    if (state.poster_choices && typeof state.poster_choices === "object") setPosterChoices(canonicalKeyMap(Object.fromEntries(Object.entries(state.poster_choices).filter((entry): entry is [string, string] => typeof entry[1] === "string" && LOCAL_POSTER.test(entry[1])))));
  }, []);
  const account = useCloudAccount({ hydrated, items, setItems, state: cloudState, applyState: applyCloudState, worth: collectionValue.totalWorth });
  const me = account.user?.id ?? "";

  const trialRoomLeft = trialRoom(items.length, account.known);
  useEffect(() => { trialRoomNow.current = trialRoomLeft; }, [trialRoomLeft]);

  // A new account sees the welcome once on this device, on Home.
  const [welcomeOpen, setWelcomeOpen] = useState(false);
  const newUser = account.user && Date.now() - new Date(account.user.created_at).getTime() < 3 * 86400000 ? account.user.id : "";
  /* eslint-disable react-hooks/set-state-in-effect -- opens once when a new account first appears */
  useEffect(() => {
    if (!newUser || welcomeSeen(newUser)) return;
    markWelcomeSeen(newUser);
    if (window.location.hash.startsWith("#/settings")) changeTab("home");
    setWelcomeOpen(true);
  }, [newUser]); // eslint-disable-line react-hooks/exhaustive-deps
  /* eslint-enable react-hooks/set-state-in-effect */

  function welcomeAction(action: WelcomeAction) {
    setWelcomeOpen(false);
    if (action === "scan") openScanner();
    else if (action === "add") changeTab("library");
    else if (action === "import") openSettingsAt("settings-import");
    else if (action === "friends") openPeople();
    else openSettingsAt("settings-appearance");
  }
  // Curated shelves (12.45). Each film shows the edition owned here, if any.
  const bookForFilm = useCallback((film: ShelfFilm): ShelfBook => {
    const known = filmReferenceByKey.get(film.key);
    return known ? shelfBookFor(film.key, known) : bookFromFilm(film);
  }, [filmReferenceByKey, shelfBookFor]);
  const refreshFilm = useCallback((film: ShelfFilm) => filmReferenceByKey.has(film.key) ? filmFromBook(bookForFilm(film)) : film, [filmReferenceByKey, bookForFilm]);
  const bookForLibrary = useCallback((film: { title: string; year: number }) => { const key = filmKey(film.title, film.year); return shelfBookFor(key, filmReferenceByKey.get(key) ?? LIBRARY_BY_KEY.get(key) as FilmReference); }, [filmReferenceByKey, shelfBookFor]);
  // Someone else's shelf shows their editions, never this device's.
  const bookFromLink = useCallback((film: ShelfFilm) => bookFromFilm(film, libraryArtworkByFilm.get(film.key)), [libraryArtworkByFilm]);
  const ownedBooks = useMemo(() => {
    if (route.kind !== "curated") return [];
    const newest = [...ownedItems].sort((a, b) => b.addedAt - a.addedAt);
    return [...new Set(newest.map((item) => filmKey(item.title, item.year)))].flatMap((key) => { const film = filmReferenceByKey.get(key); return film ? [shelfBookFor(key, film)] : []; });
  }, [route.kind, ownedItems, filmReferenceByKey, shelfBookFor]);
  const curated = useCuratedShelves({ hydrated, userId: me, lastSynced: account.lastSynced, refreshFilm });
  function newCurated() {
    const id = curated.create({ theme: shelfTheme, design: spineDesign, bookends: { ...bookends, name: "", light: true } });
    if (id) openCurated(id);
  }
  const ownedKeys = useMemo(() => new Set(ownedItems.map((item) => filmKey(item.title, item.year))), [ownedItems]);
  const myCopies = useMemo(() => items.map((item) => ({ title: item.title, year: item.year, status: item.status, format: item.format, label: item.label, cover: item.cover, artwork: item.artworkUrl })), [items]);
  const myName = account.profile?.username ?? "";
  // Films rather than copies (12.48): tonight's pick, what is watched, doubles.
  const myFilms = useMemo(() => ownedFilms(items), [items]);
  // Home for someone with a collection (12.49).
  const shelfHome = onHome && hydrated && ownedItems.length > 0;
  const homeBook = useCallback((item: DiscItem): StackBook => {
    const key = filmKey(item.title, item.year);
    return { id: item.id, key, title: item.title, year: item.year, director: item.director, format: item.format, label: item.label, edition: item.edition,
      packaging: item.packaging, discs: Number(item.discCount) || undefined, catalogue: ownedOrder.get(item.id) ?? catalogueNumber(key),
      coverSrc: resolveArtwork(posterChoices, item.title, item.year, item.artworkUrl || libraryArtworkByFilm.get(key), item.cover) };
  }, [ownedOrder, posterChoices, libraryArtworkByFilm]);
  const homeFilmBook = useCallback((film: OwnedFilm): StackBook => {
    const own = (film.copies.find((copy) => !copy.inBox && !copy.item.copy?.lent) ?? film.copies.find((copy) => !copy.inBox))?.item;
    if (own) return { ...homeBook(own), id: film.key };
    return { id: film.key, key: film.key, title: film.title, year: film.year, catalogue: catalogueNumber(film.key), coverSrc: resolveArtwork(posterChoices, film.title, film.year, libraryArtworkByFilm.get(film.key)) };
  }, [homeBook, posterChoices, libraryArtworkByFilm]);
  const unwatched = myFilms.filter((film) => !film.watched).length;
  const doubleCount = useMemo(() => { const found = findDoubles(items); return found.boxed.length + found.copies.length; }, [items]);
  const genreOf = useCallback((film: OwnedFilm) => film.copies.find((copy) => !copy.inBox && copy.item.genre)?.item.genre || LIBRARY_BY_KEY.get(film.key)?.genre || "", []);
  const renderOwned = (film: OwnedFilm) => {
    const own = film.copies.find((copy) => !copy.inBox)?.item;
    return <CoverImage title={film.title} year={film.year} artworkUrl={own?.artworkUrl || libraryArtworkByFilm.get(film.key)} cover={own?.cover} />;
  };
  // The account's name is the profile name once signed in.
  const accountName = account.profile?.display_name ?? "";
  const accountSave = account.saveProfile;
  useEffect(() => {
    if (!account.profile) return;
    if (accountName && accountName !== profileName) {
      setProfileName(accountName);
      try { localStorage.setItem(PROFILE_KEY, JSON.stringify({ name: accountName })); } catch { /* Optional preference. */ }
    } else if (!accountName && profileName) void accountSave({ display_name: profileName }).catch(() => undefined);
  }, [account.profile, accountName, accountSave, profileName]);
  const headerInitials = profileInitials || (account.profile ? initialsOf(account.profile.username) : "");
  const filmForKey = useCallback((key: string) => {
    const film = filmReferenceByKey.get(key);
    return film ? { title: film.title, year: film.year || undefined, artworkUrl: libraryArtworkByFilm.get(key) ?? film.artworkUrl } : undefined;
  }, [filmReferenceByKey, libraryArtworkByFilm]);
  const renderBookCover = useCallback((book: ShelfBook) => <CoverImage title={book.title} year={book.year} cover={book.coverSrc} />, []);
  const renderPoster = useCallback((film: PosterArgs) => <CoverImage title={film.title} year={film.year} artworkUrl={film.artworkUrl} cover={film.cover} />, []);

  const sortOptions = tab === "library"
    ? [["az", "Title A–Z"], ["year-new", "Year: newest"], ["year-old", "Year: oldest"]]
    : tab === "owned"
      ? [["added", "Recently added"], ["az", "Title A–Z"], ["director", "Director"], ["year-old", "Year: oldest"], ["year-new", "Year: newest"], ["format", "Format"], ["price", "Price paid: high to low"], ["value", "Worth: high to low"]]
      : [["added", "Recently added"], ["az", "Title A–Z"]];

  return (
    <PosterChoiceContext.Provider value={posterChoices}>
    <div className={`site-frame${onHome ? shelfHome ? " is-shelf-home" : hydrated ? " is-home" : " is-home is-waking" : ""}${route.kind === "shelf" ? " is-den" : ""}`} id="catalogue" data-shelf-theme={route.kind === "shelf" ? shelfTheme : undefined}>
      <header className="site-header">
        <div className="header-main">
          <button type="button" className="brand-lockup" onClick={() => changeTab("home")}>
            <span className="brand-disc"><Disc3 aria-hidden="true" /></span>
            <div><span className="brand-name">shelf</span><span className="sr-only"> home</span><span className="brand-subtitle" aria-hidden="true">LONG LIVE PHYSICAL MEDIA.</span></div>
          </button>
          <div className="header-actions">
            <Button type="button" variant="ghost" className="profile-button" onClick={openProfile} aria-current={route.kind === "profile" || route.kind === "people" ? "page" : undefined}><span className="profile-avatar" aria-hidden="true">{headerInitials || <UserRound />}</span> <span className="profile-button-label">Profile</span></Button>
            <Button type="button" variant="ghost" className="settings-button" onClick={() => (route.kind === "settings" ? leaveRoute() : openSettings())} aria-current={route.kind === "settings" ? "page" : undefined} aria-label="Settings"><Settings /> <span>Settings</span></Button>
            <Button type="button" variant="ghost" className="settings-button scan-button" onClick={openScanner} aria-label="Scan a barcode"><ScanBarcode /> <span>Scan</span></Button>
            <Button type="button" className="add-title-button" onClick={openBlankEditor}><Plus /> <span>Add title</span></Button>
          </div>
        </div>
        <Tabs value={navTab} onValueChange={changeTab} className="catalogue-tabs">
          <TabsList variant="line" className="catalogue-tabs-list">
            <TabsTrigger aria-controls={undefined} value="home"><HomeIcon /> Home</TabsTrigger>
            <TabsTrigger aria-controls={undefined} value="owned">Collection <span className="tab-count">{ownedItems.length}</span></TabsTrigger>
            <TabsTrigger aria-controls={undefined} value="wanted">Wantlist <span className="tab-count">{wantedItems.length}</span></TabsTrigger>
            <TabsTrigger aria-controls={undefined} value="library" onClick={() => { if (route.kind !== "tab") changeTab("library"); }}>Film Library <span className="tab-count">{FILM_LIBRARY.length}</span></TabsTrigger>
          </TabsList>
        </Tabs>
      </header>

      <main className={shelfHome ? "home-shell sh-shell" : onHome ? "home-shell wall-shell" : route.kind === "shelf" ? "home-shell den-shell" : route.kind === "settings" ? "catalogue-shell settings-shell" : route.kind === "value" || route.kind === "report" ? "catalogue-shell value-shell" : "catalogue-shell"}>
        {route.kind === "shelf" && <section className="den-page" aria-labelledby="den-title">
          <button type="button" className="den-back" onClick={openProfile}><ChevronLeft aria-hidden="true" /> Profile</button>
          <header className="den-header">
            <h1 id="den-title">My Shelf</h1>
            <p>Private collection · {shelfBooks.length} of {SHELF_LIMIT} on display</p>
            <span className="den-ornament" aria-hidden="true" />
          </header>
          {profileMessage && <p className="profile-message" role="status">{profileMessage}</p>}
          <DisplayShelf
            books={shelfBooks}
            onOpenFilm={openFilm}
            onRemove={toggleShelf}
            onMove={moveOnShelf}
            onBrowse={() => changeTab("library")}
            renderCover={(book) => <CoverImage title={book.title} year={book.year} cover={book.coverSrc} />}
            bookends={bookends}
            onLight={(light) => changeBookends({ light })}
            design={spineDesign}
          />
          {shelfBooks.length > 0 && <ShelfStats books={shelfBooks} />}
          {shelfBooks.length > 0 && <div className="den-share">
            <div className="den-share-buttons">
              <button type="button" onClick={shareShelf} disabled={sharingShelf}><Share2 aria-hidden="true" /> {sharingShelf ? "Making picture…" : "Share as picture"}</button>
              <ShelfLinkButton account={account} onSetUp={() => openSettingsAt(account.user ? "settings-link" : "account-title")} />
            </div>
            <p role="status">{shareMessage}</p>
          </div>}
          <fieldset className="den-themes">
            <legend>Shelf style</legend>
            <div className="den-theme-options">
              {SHELF_THEMES.map(([id, label]) => <label key={id} className="den-theme-option"><input type="radio" name="shelf-theme" value={id} checked={shelfTheme === id} onChange={() => chooseShelfTheme(id)} /><span className={`den-theme-swatch ${id}`} aria-hidden="true" />{label}</label>)}
            </div>
          </fieldset>
          <BookendPicker value={bookends} onChange={changeBookends} />
          {shelfCandidates.length > 0 && shelfBooks.length < SHELF_LIMIT && <section className="den-wings" aria-labelledby="den-wings-title">
            <div className="den-wings-heading"><h2 id="den-wings-title">Waiting in the wings</h2><p>Films you own. Tap one to put it on the shelf.</p></div>
            <ul className="den-wings-row">
              {shelfCandidates.map((book) => <li key={book.key}><button type="button" onClick={() => toggleShelf(book.key)}><span className="sr-only">Put {book.title} on the shelf</span><CoverImage title={book.title} year={book.year} cover={book.coverSrc} /><span className="den-wings-add" aria-hidden="true"><Plus /></span><span className="den-wings-title" aria-hidden="true">{book.title}</span></button></li>)}
            </ul>
          </section>}
          <MyShelves curated={curated} bookFor={bookForFilm} onOpen={openCurated} onNew={newCurated} onExplore={() => openExplore()} />
          <p className="den-note">{shelfBooks.length >= SHELF_LIMIT ? "The shelf is full. Take a film off to make room." : "Add any film with the Shelf button on its page. An edition you own shows its own cover."}</p>
        </section>}
        {route.kind === "curated" && <CuratedShelfPage key={route.id} id={route.id} curated={curated} account={account} bookFor={bookForFilm} bookForLibrary={bookForLibrary} owned={ownedBooks} films={FILM_LIBRARY}
          renderCover={renderBookCover} onOpenFilm={openFilm} onBack={openProfile} onAccount={() => openSettingsAt("account-title")} />}
        {route.kind === "shared" && <SharedShelfPage key={route.id} id={route.id} myName={myName} owned={ownedKeys} onExplore={() => openExplore()} onEdit={openCurated} signedIn={Boolean(me)} bookFor={bookFromLink} renderCover={renderBookCover} onOpenFilm={openFilm} onOpenUser={openUser}
          onStart={() => changeTab("home")} onSignIn={() => openSettingsAt("account-title")} />}
        {route.kind === "explore" && <ExplorePage tab={route.tab} onTab={openExplore} signedIn={Boolean(me)} myName={myName} bookFor={bookFromLink} owned={ownedKeys} onOpen={openSharedShelf}
          onBack={() => changeTab("home")} onFindPeople={openPeople} onNew={newCurated} onSignIn={() => openSettingsAt("account-title")} />}
        {route.kind === "film" && <FilmDetail
          filmId={route.key}
          items={items}
          ratingOf={(id) => ratings[editionKey(id)] || 0}
          inTopFour={shelf.includes(route.key)}
          onRate={(id, value) => updateRating(editionKey(id), value)}
          onToggleTopFour={() => toggleShelf(route.key)}
          onBack={leaveRoute}
          onOpenFilm={openFilm}
          onOpenPerson={openPerson}
          onAddEdition={(film, status) => openLibraryEditor(film, status)}
          onEditItem={openItemEditor}
          onEditCopy={setCopyId}
          onReturned={returned}
          onMarkWatched={(watched) => setWatched(route.key, watched)}
          accessionFor={(item) => ownedOrder.get(item.id)}
          chosenPoster={posterChoices[route.key]}
          onChoosePoster={(path) => setPosterChoices((current) => {
            const next = { ...current };
            if (path) next[route.key] = path;
            else delete next[route.key];
            return next;
          })}
          renderPoster={(film) => <CoverImage title={film.title} year={film.year} artworkUrl={film.artworkUrl} />}
        />}
        {route.kind === "person" && <PersonDetail
          slug={route.slug}
          onBack={leaveRoute}
          onOpenFilm={openFilm}
          renderPoster={(film) => <CoverImage title={film.title} year={film.year} artworkUrl={film.artworkUrl} />}
        />}
        {route.kind === "report" && <CollectionReportPage
          report={collectionReport}
          name={account.profile?.display_name || account.profile?.username || profileName || "My collection"}
          onBack={openProfile}
          onAdd={openBlankEditor}
          onFormat={(value) => { changeTab("owned"); setFormat(value); window.scrollTo({ top: 0 }); }}
          onDirector={(value) => { changeTab("owned"); setDirector(value); window.scrollTo({ top: 0 }); }}
          onGenre={(value) => { changeTab("owned"); setGenre(value); window.scrollTo({ top: 0 }); }}
          onOpenItem={(item) => openFilm(filmKey(item.title, item.year))}
          renderCover={(item) => <CoverImage title={item.title} year={item.year} artworkUrl={item.artworkUrl || libraryArtworkByFilm.get(filmKey(item.title, item.year))} cover={item.cover} />}
        />}
        {route.kind === "value" && <CollectionValuePage
          value={collectionValue}
          showSpending={showSpending}
          onToggleSpending={toggleSpending}
          onBack={openProfile}
          onEdit={openItemEditor}
          onInsurance={() => openPage("insurance")}
          renderCover={(item) => <CoverImage title={item.title} year={item.year} artworkUrl={item.artworkUrl || libraryArtworkByFilm.get(filmKey(item.title, item.year))} cover={item.cover} />}
        />}
        {route.kind === "settings" && <section className="settings-page" aria-labelledby="settings-title">
          <DetailBack onBack={leaveRoute} />
          <header className="settings-page-header"><p className="eyebrow">App &amp; data</p><h1 id="settings-title">Settings</h1></header>
          {storageError && <p role="alert" className="data-warning">{storageError}</p>}
          <AccountPanel account={account} localName={profileName} onSignedUp={() => changeTab("home")} />
          <PrivacyPanel account={account} />
          <ShelfLinkPanel account={account} />
          <ShelfAppearance design={spineDesign} onChange={chooseSpineDesign} films={appearanceFilms} />
          <section className="settings-panel" aria-labelledby="settings-app">
            <div><h2 id="settings-app">App</h2><p>Install Shelf on this device, or update it to the latest version. Updating never removes your collection.</p></div>
            <div className="backup-actions"><InstallAppButton disabled={Boolean(storageError) || editorOpen} /></div>
            <p className="app-version">Shelf version {APP_VERSION}</p>
          </section>
          <section className="settings-panel" aria-labelledby="settings-backup">
            <div><h2 id="settings-backup">Backup &amp; restore</h2><p>Your collection, ratings and shelf are saved in this app on this device. Download a backup before changing phones or clearing app data.</p></div>
            <div className="backup-actions"><Button variant="outline" onClick={() => void downloadBackup()} disabled={!hydrated}>Download full backup</Button><Button variant="outline" onClick={() => restoreInput.current?.click()} disabled={!hydrated}>Restore backup</Button></div>
            <input ref={restoreInput} type="file" accept=".json,application/json" hidden onChange={(event) => { const file = event.target.files?.[0]; if (file) void restoreBackup(file); event.target.value = ""; }} />
            <p className="results-note">Backup includes both lists, editions, ratings, your shelf, curated shelves, notes, poster choices and uploaded images. Photos of your copies are in it too. Restore adds what is missing and keeps what is here.</p>
            {backupMessage && <p role="status">{backupMessage}</p>}
          </section>
          <section className="settings-panel" aria-labelledby="settings-import">
            <div><h2 id="settings-import">Import</h2><p>Add a whole list of films at once from a spreadsheet (CSV).</p></div>
            <CsvImport
              films={FILM_LIBRARY}
              existing={items}
              disabled={!hydrated || Boolean(storageError)}
              onImport={importRows}
              room={hydrated ? trialRoomLeft : Infinity}
              onNeedAccount={openSignUp}
              onUndo={undoImport}
              renderCover={(film) => <CoverImage title={film.title} year={film.year} artworkUrl={film.artworkUrl} />}
            />
          </section>
          <section className="settings-panel" aria-labelledby="settings-export">
            <div><h2 id="settings-export">Export</h2><p>Spreadsheet files (CSV) of your lists, for Excel, Numbers or Google Sheets.</p></div>
            <div className="backup-actions"><Button variant="outline" onClick={() => exportCollection("owned")} disabled={!ownedItems.length}><Download /> Export collection</Button><Button variant="outline" onClick={() => exportCollection("wanted")} disabled={!wantedItems.length}><Download /> Export wantlist</Button></div>
          </section>
        </section>}
        {route.kind === "profile" && <div className="profile-page profile-home">
          <section className="profile-head" aria-labelledby="profile-title">
            <span className="profile-avatar large" aria-hidden="true">{profileInitials || <UserRound />}</span>
            <div className="profile-head-text">
              {editingName ? <form className="profile-name-form" onSubmit={(event) => { event.preventDefault(); saveProfileName(nameDraft); }}>
                <label htmlFor="profile-name" className="sr-only">Your name</label>
                <Input id="profile-name" value={nameDraft} maxLength={40} autoFocus autoComplete="name" onChange={(event) => setNameDraft(event.target.value)} placeholder="Your name" />
                <Button type="submit" size="sm">Save</Button>
                <Button type="button" size="sm" variant="ghost" onClick={() => setEditingName(false)}>Cancel</Button>
              </form> : <h1 id="profile-title">{profileName || "Your profile"} <button type="button" className="profile-edit-name" onClick={() => { setNameDraft(profileName); setEditingName(true); }} aria-label={profileName ? "Change your name" : "Add your name"}><Pencil aria-hidden="true" /></button></h1>}
              <p>{collectorSince ? `Collecting since ${collectorSince}` : "Add your first edition to start your collection"}</p>
              {me && account.profile && <OwnFollowLine me={me} username={account.profile.username} onOpenPeople={openPeople} />}
            </div>
          </section>
          {account.configured && !account.user && <button type="button" className="value-teaser account-teaser" onClick={openSettings}>
            <span className="value-teaser-text"><span className="value-teaser-kicker">Accounts</span><span className="account-teaser-title">Create your Shelf account</span><span className="value-teaser-meta">Sync this collection to every device and follow your friends&rsquo; shelves.</span></span>
            <ArrowRight aria-hidden="true" />
          </button>}

          <div className="profile-stats profile-figures" aria-label="Collection summary">
            <button type="button" onClick={() => changeTab("owned")}><strong>{ownedItems.length}</strong><span>Collected</span></button>
            <button type="button" onClick={() => changeTab("wanted")}><strong>{wantedItems.length}</strong><span>Wanted</span></button>
            <div title={`${ratedValues.length} editions rated`}><strong>{personalAverage ? `★${personalAverage.toFixed(1)}` : "—"}</strong><span>Edition rating</span></div>
            <button type="button" onClick={openValue}><strong>{collectionValue.totalWorth ? (collectionValue.totalWorth < 1000 ? wholeMoney : compactMoney).format(collectionValue.totalWorth) : "—"}</strong><span>Worth</span></button>
          </div>

          <section className="home-section profile-favourites">
            <div className="home-section-heading"><div><p className="eyebrow">Top ten</p><h2>On my shelf</h2></div><button type="button" onClick={openShelf}>Visit my shelf</button></div>
            {shelfBooks.length ? <ol className="profile-fav-row">{shelfBooks.map((book) => <li key={book.key}><button type="button" onClick={() => openFilm(book.key)}><span className="sr-only">Open {book.title}</span><CoverImage title={book.title} year={book.year} cover={book.coverSrc} /></button></li>)}</ol> : <button type="button" className="shelf-teaser" onClick={openShelf}>
              <span className="shelf-teaser-glow" aria-hidden="true" />
              <ShelfTeaserSpines books={shelfBooks} />
              <span className="shelf-teaser-text">
                <span className="shelf-teaser-kicker">Private collection</span>
                <span className="shelf-teaser-title">Set up my shelf</span>
                <span className="shelf-teaser-meta">Choose up to ten films to display</span>
              </span>
              <ArrowRight className="shelf-teaser-arrow" aria-hidden="true" />
            </button>}
          </section>

            <LoansPanel loans={loansOf(ownedItems)} onOpen={(item) => openFilm(filmKey(item.title, item.year))} onReturn={returned} renderCover={(item) => <CoverImage title={item.title} year={item.year} artworkUrl={item.artworkUrl || libraryArtworkByFilm.get(filmKey(item.title, item.year))} cover={item.cover} />} />

            <MyShelves curated={curated} bookFor={bookForFilm} onOpen={openCurated} onNew={newCurated} onExplore={() => openExplore()} />

            {ownedItems.length > 0 && <section className="home-section profile-teasers">
              <button type="button" className="value-teaser" onClick={() => openPage("tonight")}>
                <span className="value-teaser-text"><span className="value-teaser-kicker">Tonight</span><span className="account-teaser-title">Pick a film to watch</span><span className="value-teaser-meta">{unwatched === myFilms.length ? "And keep track of what you’ve watched" : unwatched ? `${unwatched} not watched yet` : "You’ve watched them all"}</span></span>
                <ArrowRight aria-hidden="true" />
              </button>
              <button type="button" className="value-teaser" onClick={() => openPage("doubles")}>
                <span className="value-teaser-text"><span className="value-teaser-kicker">Overlaps</span><span className="account-teaser-title">Doubles and box sets</span><span className="value-teaser-meta">{doubleCount ? `${doubleCount} ${doubleCount === 1 ? "film" : "films"} you have more than once` : "Find films you own twice"}</span></span>
                <ArrowRight aria-hidden="true" />
              </button>
              <button type="button" className="value-teaser" onClick={openReport}>
                <span className="value-teaser-text">
                  <span className="value-teaser-kicker">Collector&rsquo;s report</span>
                  <span className="account-teaser-title">What you collect</span>
                  <span className="value-teaser-meta">{collectionReport.headline || "Your formats, directors, decades and genres"}</span>
                </span>
                <ArrowRight aria-hidden="true" />
              </button>
              <button type="button" className="value-teaser" onClick={openValue}>
                <span className="value-teaser-text">
                  <span className="value-teaser-kicker">Collection value</span>
                  <span className="value-teaser-total">{collectionValue.totalWorth ? (Math.round(collectionValue.totalLow) === Math.round(collectionValue.totalHigh) ? wholeMoney.format(collectionValue.totalHigh) : `${wholeMoney.format(collectionValue.totalLow)}–${wholeMoney.format(collectionValue.totalHigh)}`) : "Add prices"}</span>
                  <span className="value-teaser-meta">{collectionValue.totalWorth ? `Best guess ${wholeMoney.format(collectionValue.totalWorth)} · ${collectionValue.count} ${collectionValue.count === 1 ? "edition" : "editions"}` : "Add prices to see what your collection is worth"}</span>
                </span>
                <ArrowRight aria-hidden="true" />
              </button>
            </section>}

            {collectionBooks.length > 0 && <section className="home-section">
              <div className="home-section-heading"><div><p className="eyebrow">At a glance</p><h2>My collection</h2></div></div>
              <ShelfStats books={collectionBooks} />
            </section>}

            <section className="home-section recent-section">
              <div className="home-section-heading"><div><p className="eyebrow">In your collection</p><h2>Recently added</h2></div><button type="button" onClick={() => changeTab("owned")}>View collection</button></div>
              {recentOwned.length ? <div className="recent-grid">{recentOwned.map((item) => {
                const key = filmKey(item.title, item.year);
                return <ProfilePoster key={item.id} accession={{ kind: "acc", number: ownedOrder.get(item.id) }} title={item.title} year={item.year} director={item.director} artworkUrl={item.artworkUrl || libraryArtworkByFilm.get(key)} cover={item.cover} rating={ratings[editionKey(item.id)] || 0} favourite={shelf.includes(key)} onRate={(value) => updateRating(editionKey(item.id), value)} onToggleFavourite={() => toggleShelf(key)} onOpen={() => openFilm(key)} />;
              })}</div> : <div className="home-empty"><Film /><div><strong>Your physical shelf starts here.</strong><p>Add a DVD, Blu-ray, 4K or VHS edition, then it will appear on your profile.</p></div><Button onClick={openBlankEditor}><Plus /> Add a title</Button></div>}
            </section>
        </div>}
        {route.kind === "tonight" && <TonightPage films={myFilms} genreOf={genreOf} renderCover={renderOwned} onMark={setWatched} onOpenFilm={openFilm} onBack={leaveRoute} />}
        {route.kind === "doubles" && <DoublesPage items={items} renderCover={renderOwned} onOpenFilm={openFilm} onEditBox={setCopyId} onBack={openProfile} />}
        {route.kind === "insurance" && hydrated && <InsurancePage items={items} name={profileName} onBack={openValue} />}
        {route.kind === "soon" && <ComingSoonPage discs={upcoming} status={news.status} labels={newsLabels} onBack={() => changeTab("home")} onOpenFilm={openFilm} onWant={wantUpcoming} renderCover={upcomingCover} />}
        {route.kind === "news" && <NewsPage news={news.data} status={news.status} onRefresh={news.refresh} index={newsIndex} labels={newsLabels} onBack={() => changeTab("home")} />}
        {route.kind === "people" && (me ? <PeoplePage me={me} onOpenUser={openUser} onBack={openProfile} /> : <section className="people-page"><h1>Find people</h1><p className="people-empty">Sign in to find and follow your friends.</p><Button type="button" onClick={openSettings}>Sign in or create an account</Button></section>)}
        {route.kind === "user" && <PublicProfilePage key={route.username} mine={myCopies} bookFromLink={bookFromLink} onOpenShelf={openSharedShelf} username={route.username} me={me || undefined} renderPoster={renderPoster} filmForKey={filmForKey} onOpenFilm={openFilm} onOpenOwnProfile={openProfile} onBack={() => window.history.length > 1 ? window.history.back() : openPeople()} onSignIn={openSettings} onStart={() => changeTab("home")} />}
        {route.kind === "tab" && <>
        {storageError && <p role="alert" className="data-warning">{storageError}</p>}
        {shelfHome ? (
          <ShelfHome owned={ownedItems} films={myFilms} design={spineDesign} bookOf={homeBook} bookOfFilm={homeFilmBook} renderCover={(book) => <CoverImage title={book.title} year={book.year} cover={book.coverSrc} />}
            loans={loansOf(ownedItems)} arriving={(upcoming ?? []).filter((disc) => disc.mine === "wanted")}
            onOpenFilm={openFilm} onMark={setWatched} onTonight={() => openPage("tonight")} onAll={() => changeTab("owned")} onTopTen={openShelf} onSignIn={account.configured && !account.user ? openSettings : undefined} onSoon={openSoon}>
            {me && <FollowFeed me={me} renderPoster={renderPoster} filmForKey={filmForKey} onOpenFilm={openFilm} onOpenUser={openUser} onFindPeople={openPeople} />}
            <ComingSoonTeaser discs={upcoming} onOpen={openSoon} renderCover={upcomingCover} />
            <NewsTeaser news={news.data} status={news.status} index={newsIndex} onOpen={openNews} />
            <ExploreTeaser signedIn={Boolean(me)} myName={myName} bookFor={bookFromLink} owned={ownedKeys} onOpen={openSharedShelf} onExplore={() => openExplore()} />
          </ShelfHome>
        ) : tab === "home" ? (
          <div className="profile-page wall-home">
            <section className="wall-hero" aria-labelledby="wall-title">
              <div className="wall-grid" style={{ "--wall-rows": Math.ceil(heroWall.length / 6) } as CSSProperties}>
                {[0, 1].map((copy) => heroWall.map((film) => <button type="button" key={`${copy}-${film.key}`} className="wall-poster" onClick={() => openFilm(film.key)} tabIndex={-1} aria-hidden={copy === 1 || undefined}><span className="sr-only">Open {film.title}</span><CoverImage title={film.title} year={film.year} artworkUrl={film.artworkUrl} /></button>))}
              </div>
              <div className="wall-fade" aria-hidden="true" />
              <div className="wall-copy">
                <h1 id="wall-title">Some films are<br /> worth&nbsp;owning.</h1>
                <p>Streaming comes and goes. Your collection stays. Catalogue your films, showcase your favourites and find your next addition.</p>
                <div className="wall-actions">
                  <button type="button" className="wall-action primary" onClick={openShelf}><LibraryIcon aria-hidden="true" /> Visit my shelf</button>
                  <button type="button" className="wall-action" onClick={openProfile}><UserRound aria-hidden="true" /> My profile</button>
                  <button type="button" className="wall-action" onClick={() => changeTab("library")}><LibraryBig aria-hidden="true" /> Browse the library</button>
                  {account.configured && !account.user && <button type="button" className="wall-action" onClick={openSettings}>Sign in</button>}
                </div>
              </div>
            </section>

            {me && <FollowFeed me={me} renderPoster={renderPoster} filmForKey={filmForKey} onOpenFilm={openFilm} onOpenUser={openUser} onFindPeople={openPeople} />}

            <section className="home-section" aria-labelledby="home-features-title">
              <h2 id="home-features-title" className="sr-only">What Shelf does</h2>
              <div className="home-features">
                <button type="button" className="home-feature" onClick={() => changeTab("owned")}>
                  <Disc3 aria-hidden="true" />
                  <strong>Catalogue your editions</strong>
                  <span>Every VHS, DVD, Blu-ray, 4K and boutique release, with its label, packaging and region.</span>
                </button>
                <button type="button" className="home-feature" onClick={openShelf}>
                  <LibraryIcon aria-hidden="true" />
                  <strong>Build your shelf</strong>
                  <span>Ten favourites, spine out, in a cabinet styled your way.</span>
                </button>
                <button type="button" className="home-feature" onClick={openValue}>
                  <Sparkles aria-hidden="true" />
                  <strong>Track what you paid and what it&rsquo;s worth</strong>
                  <span>A value range for the whole collection, from your prices and your estimates.</span>
                </button>
              </div>
            </section>

            <ExploreTeaser signedIn={Boolean(me)} myName={myName} bookFor={bookFromLink} owned={ownedKeys} onOpen={openSharedShelf} onExplore={() => openExplore()} />

            <section className="home-section">
              <div className="home-section-heading"><div><p className="eyebrow">From the film library</p><h2>Today&rsquo;s picks</h2></div><button type="button" onClick={() => changeTab("library")}>Browse all</button></div>
              <div className="home-picks">{libraryPicks.map((film) => {
                const key = filmKey(film.title, film.year);
                return <button type="button" key={key} className="home-pick" onClick={() => openFilm(key)}><span className="sr-only">Open {film.title} ({film.year})</span><CoverImage title={film.title} year={film.year} artworkUrl={film.artworkUrl} /><span className="home-pick-title" aria-hidden="true">{film.title}</span><span className="home-pick-meta" aria-hidden="true">{film.year} · {film.director}</span></button>;
              })}</div>
            </section>

            <ComingSoonTeaser discs={upcoming} onOpen={openSoon} renderCover={upcomingCover} />

            <NewsTeaser news={news.data} status={news.status} index={newsIndex} onOpen={openNews} />
          </div>
        ) : (<>
        <section className="search-strip" aria-label="Search and view controls">
          <div className="search-box"><Search aria-hidden="true" /><Input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder={tab === "library" ? `Search ${FILM_LIBRARY.length.toLocaleString()} films, directors or genres` : `Search your ${tab === "owned" ? "collection" : "wantlist"}`} aria-label="Search catalogue" /></div>
          <div className="view-switch" aria-label="Choose view">
            <Button type="button" size="icon-sm" variant={shownView === "grid" ? "default" : "ghost"} onClick={() => setView("grid")} aria-label="Grid view" aria-pressed={shownView === "grid"}><Grid3X3 /></Button>
            <Button type="button" size="icon-sm" variant={shownView === "list" ? "default" : "ghost"} onClick={() => setView("list")} aria-label="List view" aria-pressed={shownView === "list"}><ListIcon /></Button>
            {tab === "owned" && <Button type="button" size="icon-sm" variant={shownView === "shelves" ? "default" : "ghost"} onClick={() => setView("shelves")} aria-label="Shelves view" aria-pressed={shownView === "shelves"}><LibraryIcon /></Button>}
          </div>
        </section>

        <div className="mobile-filters">
          <FilterControls compact tab={tab} genres={currentMetadata.genres} directors={currentMetadata.directors} genre={genre} setGenre={setGenre} director={director} setDirector={setDirector} format={format} setFormat={setFormat} packaging={packaging} setPackaging={setPackaging} places={whereOptions} where={where} setWhere={setWhere} clear={clearFilters} hasFilters={hasFilters} />
        </div>

        <div className="catalogue-workspace">
          <aside className="filter-panel" aria-label="Catalogue filters">
            <div className="filter-heading"><span>Filter</span><span>{records.length} results</span></div>
            <FilterControls tab={tab} genres={currentMetadata.genres} directors={currentMetadata.directors} genre={genre} setGenre={setGenre} director={director} setDirector={setDirector} format={format} setFormat={setFormat} packaging={packaging} setPackaging={setPackaging} places={whereOptions} where={where} setWhere={setWhere} clear={clearFilters} hasFilters={hasFilters} />
            <div className="index-note"><span className="index-rule" /><strong>{FILM_LIBRARY.length} films indexed</strong><p>The reference library supplies film details and bundled poster artwork.</p></div>
          </aside>

          <section className="results-panel" aria-live="polite">
            <div className="results-heading">
              <div><p className="eyebrow">{tab === "owned" ? "My collection" : tab === "wanted" ? "My wantlist" : "Reference index"}</p><h1>{tab === "owned" ? "Collected editions" : tab === "wanted" ? "Titles to find" : "Film library"}</h1>{tab === "library" && <p className="results-note">Browse the reference list, then add a specific DVD or Blu-ray edition to your shelf.</p>}</div>
              <div className="results-tools"><span>{records.length} {records.length === 1 ? "title" : "titles"}</span><NativeSelect aria-label="Sort titles" value={sort} onChange={(event) => setSort(event.target.value)}>{sortOptions.map(([value, label]) => <NativeSelectOption key={value} value={value}>{label}</NativeSelectOption>)}</NativeSelect></div>
            </div>
            {hydrated && tab !== "library" && items.length > 0 && !account.known && <TrialCount count={items.length} onSignUp={openSignUp} />}
            <PeopleMatches people={peopleHits} onOpenPerson={openPerson} />

            {!hydrated && tab !== "library" ? (
              <div className={shownView === "list" ? "cover-list" : "cover-grid"}>{Array.from({ length: 8 }).map((_, index) => <Skeleton key={index} className="catalogue-skeleton" />)}</div>
            ) : !visibleRecords.length && peopleHits.length ? (
              <p className="results-note people-only-note">No film titles match. Open a person above to see their films.</p>
            ) : visibleRecords.length ? (
              <>
                {shownView === "shelves" ? <LibraryStacks books={stackBooks} design={spineDesign} onOpenFilm={openFilm} onEdit={(id) => { const item = items.find((entry) => entry.id === id); if (item) openItemEditor(item); }} renderCover={(book) => <CoverImage title={book.title} year={book.year} cover={book.coverSrc} />} /> :
                <div className={shownView === "grid" ? "cover-grid" : "cover-list"}>
                  {visibleRecords.map((record) => {
                    const statuses = record.kind === "library" ? statusByFilm.get(record.key) : undefined;
                    const matchedArtworkUrl = record.kind === "item" ? libraryArtworkByFilm.get(filmKey(record.item.title, record.item.year)) : undefined;
                    const key = record.kind === "library" ? record.key : filmKey(record.item.title, record.item.year);
                    const accession: AccessionMark = record.kind === "item" && record.item.status === "owned" ? { kind: "acc", number: record.shelfNumber } : { kind: "cat", number: catalogueNumber(key) };
                    return <FilmCard key={record.key} record={record} view={shownView} accession={accession} owned={statuses?.has("owned")} wanted={statuses?.has("wanted")} matchedArtworkUrl={matchedArtworkUrl} rating={record.kind === "item" ? ratings[editionKey(record.item.id)] || 0 : 0} inTopFour={shelf.includes(key)} onRate={(value) => record.kind === "item" && updateRating(editionKey(record.item.id), value)} onToggleTopFour={() => toggleShelf(key)} onOpen={() => record.kind === "item" ? openItemEditor(record.item) : openLibraryEditor(record.film, "owned")} onOpenFilm={() => openFilm(key)} onAdd={(status) => record.kind === "library" && openLibraryEditor(record.film, status)} />;
                  })}
                </div>}
                {tab === "library" && pageCount > 1 && (
                  <div className="pagination-row"><Pagination><PaginationContent><PaginationItem><PaginationPrevious href="#catalogue" aria-disabled={page === 1} className={page === 1 ? "pointer-events-none opacity-40" : ""} onClick={(event) => { event.preventDefault(); setPage((current) => Math.max(1, current - 1)); window.scrollTo({ top: 0, behavior: "smooth" }); }} /></PaginationItem><PaginationItem><span className="page-readout">Page {page} of {pageCount}</span></PaginationItem><PaginationItem><PaginationNext href="#catalogue" aria-disabled={page === pageCount} className={page === pageCount ? "pointer-events-none opacity-40" : ""} onClick={(event) => { event.preventDefault(); setPage((current) => Math.min(pageCount, current + 1)); window.scrollTo({ top: 0, behavior: "smooth" }); }} /></PaginationItem></PaginationContent></Pagination></div>
                )}
              </>
            ) : (
              <Empty className="catalogue-empty">
                <EmptyHeader><EmptyMedia variant="icon"><Film /></EmptyMedia><EmptyTitle>{hasFilters ? "No matching titles" : tab === "owned" ? "Your collection is empty" : tab === "wanted" ? "Your wantlist is empty" : "No films found"}</EmptyTitle><EmptyDescription>{hasFilters ? "Try clearing a filter or changing your search." : tab === "owned" ? "Scan a barcode, add a title by name, or bring in a list you already keep." : "Add a title when you spot an edition you want to track down."}</EmptyDescription></EmptyHeader>
                <EmptyContent>{hasFilters ? <Button type="button" variant="outline" onClick={clearFilters}>Clear filters</Button> : <div className="empty-actions"><Button type="button" onClick={openBlankEditor}><Plus /> Add title</Button>{tab === "owned" && <Button type="button" variant="outline" onClick={openScanner}><ScanBarcode /> Scan a barcode</Button>}{tab === "owned" && <Button type="button" variant="outline" onClick={() => openSettingsAt("settings-import")}>Import a list</Button>}{tab !== "library" && <Button type="button" variant="outline" onClick={() => changeTab("library")}>Browse film library</Button>}</div>}</EmptyContent>
              </Empty>
            )}
            <p className="artwork-credit">Poster artwork from <a href="https://www.themoviedb.org/" target="_blank" rel="noreferrer">TMDB</a>, bundled with Shelf. Images remain the property of their respective owners.</p>
          </section>
        </div>
        </>)}
        </>}
      </main>

      <InstallBanner hidden={editorOpen || scanOpen || welcomeOpen || route.kind === "settings" || ((route.kind === "user" || route.kind === "shared") && !me)} />
      <Welcome open={welcomeOpen} name={account.profile?.display_name || account.profile?.username || ""} onClose={() => setWelcomeOpen(false)} onAction={welcomeAction} userId={me || undefined} />
      <AccountPrompt open={promptOpen} count={items.length} onClose={() => setPromptOpen(false)} onSignUp={openSignUp} />

      <nav className="mobile-bottom-nav" aria-label="Primary navigation">
        <button type="button" className={navTab === "home" ? "active" : ""} aria-current={navTab === "home" ? "page" : undefined} onClick={() => changeTab("home")}><HomeIcon /><span>Home</span></button>
        <button type="button" className={navTab === "owned" ? "active" : ""} aria-current={navTab === "owned" ? "page" : undefined} onClick={() => changeTab("owned")}><Disc3 /><span>Collection</span></button>
        <button type="button" className="mobile-add" onClick={openBlankEditor} aria-label="Add title"><CirclePlus aria-hidden="true" /><span>Add</span></button>
        <button type="button" className={navTab === "wanted" ? "active" : ""} aria-current={navTab === "wanted" ? "page" : undefined} onClick={() => changeTab("wanted")}><Bookmark /><span>Wantlist</span></button>
        <button type="button" className={navTab === "library" ? "active" : ""} aria-current={navTab === "library" ? "page" : undefined} onClick={() => changeTab("library")}><LibraryBig /><span>Library</span></button>
      </nav>

      <BarcodeScanner
        open={scanOpen}
        onOpenChange={setScanOpen}
        films={FILM_LIBRARY}
        renderCover={(film) => <CoverImage title={film.title} year={film.year} artworkUrl={film.artworkUrl} />}
        existing={scannedAlready}
        onChoose={chooseScanned}
        signedIn={Boolean(me)}
      />

      <Sheet open={editorOpen} onOpenChange={(open) => { setEditorOpen(open); if (!open) setJustAdded(""); }}>
        <SheetContent className="editor-sheet" side="right">
          <SheetHeader className="editor-header"><SheetTitle>{editingId ? "Edit edition" : "Add an edition"}</SheetTitle><SheetDescription>{editingId ? "Change anything about this copy." : "Pick the film and format. Everything else is optional."}</SheetDescription></SheetHeader>
          {!editingId && (scannedCode
            ? <p className="editor-scanned" role="status"><ScanBarcode aria-hidden="true" /> From barcode {scannedCode}. Check the details, then add it.</p>
            : <button type="button" className="editor-scan" onClick={openScanner}><ScanBarcode aria-hidden="true" /><span><strong>Scan the barcode</strong><small>Point your camera at the back of the case</small></span></button>)}
          <form className="edition-form" onSubmit={saveItem} onInvalidCapture={() => setMoreOpen(true)}>
            {justAdded && <p className="editor-added" role="status"><Check aria-hidden="true" /> {justAdded} added. Ready for the next one.</p>}
            <div className="form-section">
              <FilmField
                key={editorRun}
                title={draft.title}
                year={draft.year}
                chosen={draftFilm}
                films={FILM_LIBRARY}
                note={draftNote}
                renderCover={(film) => <CoverImage title={film.title} year={film.year} artworkUrl={film.artworkUrl} />}
                onPick={(film) => setDraft((current) => ({ ...current, title: film.title, year: String(film.year), director: film.director, genre: film.genre, cover: "" }))}
                onType={(value) => setDraft((current) => ({ ...current, ...value }))}
              />
            </div>
            <div className="form-section form-essentials">
              <ChipGroup name="format" legend="Format" options={[...FORMATS.filter((value) => value !== "All"), ...(FORMATS.includes(draft.format) ? [] : [draft.format])].filter(Boolean).map((value) => ({ id: value, label: value }))} value={draft.format} onChange={chooseFormat} />
              {draft.status === "owned" && <ChipGroup name="condition" legend="Condition" hint="optional" options={CONDITIONS.filter((entry) => !entry.hidden || entry.id === draft.condition)} value={draft.condition} onChange={(id) => setDraft((current) => ({ ...current, condition: id as ConditionId }))} onClear={() => setDraft((current) => ({ ...current, condition: "" }))} />}
              <ChipGroup name="status" legend={editingId ? "In" : "Add to"} options={[{ id: "owned", label: "Collection" }, { id: "wanted", label: "Wantlist" }]} value={draft.status} onChange={(id) => setDraft((current) => ({ ...current, status: id as ShelfStatus }))} />
            </div>

            <details className="form-more" open={moreOpen} onToggle={(event) => setMoreOpen(event.currentTarget.open)}>
            <summary>{editingId ? "More details" : "Add details"}<small>{draftExtras || "Label, region, price, notes, cover. All optional."}</small></summary>
            <div className="form-section"><span className="form-section-label">Edition</span>
              <div className="field-grid">
                <div className="form-field"><Label htmlFor="packaging">Packaging</Label><NativeSelect id="packaging" value={draft.packaging} onChange={(event) => setDraft((current) => ({ ...current, packaging: event.target.value }))}>{packagingsFor(draft.format, draft.packaging).map((value) => <NativeSelectOption key={value} value={value}>{value}</NativeSelectOption>)}</NativeSelect></div>
                <div className="form-field"><Label htmlFor="region">{draft.format === "VHS" ? "TV system" : "Region"}</Label><NativeSelect id="region" value={draft.region} onChange={(event) => setDraft((current) => ({ ...current, region: event.target.value }))}><NativeSelectOption value="">Unknown / not listed</NativeSelectOption>{regionOptions(draft.format, draft.region).map((option) => <NativeSelectOption key={option.value} value={option.value}>{option.label}</NativeSelectOption>)}</NativeSelect></div>
                <div className="form-field"><Label htmlFor="label">Label / distributor</Label><Input id="label" value={draft.label} onChange={(event) => setDraft((current) => ({ ...current, label: event.target.value }))} placeholder="Criterion, Arrow, Second Sight…" /></div>
                <div className="form-field field-wide"><Label htmlFor="edition">Edition name</Label><Input id="edition" value={draft.edition} onChange={(event) => setDraft((current) => ({ ...current, edition: event.target.value }))} placeholder="Director’s cut, 4K remaster…" /></div>
              </div>
              {regionWarning(draft.region) && <p className="region-help">{regionWarning(draft.region)}</p>}
            </div>

            <div className="form-section"><span className="form-section-label">Credits</span>
              <datalist id="genre-options">{uniqueSorted(FILM_LIBRARY.map((film) => film.genre)).map((value) => <option key={value} value={value} />)}</datalist>
              <datalist id="director-options">{directorOptions(FILM_LIBRARY.map((film) => film.director)).map((value) => <option key={value} value={value} />)}</datalist>
              <div className="field-grid">
                <div className="form-field"><Label htmlFor="genre">Genre</Label><Input id="genre" list="genre-options" value={draft.genre} onChange={(event) => setDraft((current) => ({ ...current, genre: event.target.value }))} placeholder="Drama" /></div>
                <div className="form-field field-wide"><Label htmlFor="director">Director</Label><Input id="director" list="director-options" value={draft.director} onChange={(event) => setDraft((current) => ({ ...current, director: event.target.value }))} placeholder="Director name" /></div>
              </div>
            </div>

            <div className="form-section"><span className="form-section-label">Release</span>
              <div className="field-grid">
                <div className="form-field"><Label htmlFor="country">Country</Label><Input id="country" value={draft.country} onChange={(event) => setDraft((current) => ({ ...current, country: event.target.value }))} placeholder="Australia, UK, Japan…" /></div>
                <div className="form-field"><Label htmlFor="pressingYear">Pressing year</Label><Input id="pressingYear" type="number" min="1900" max="2100" inputMode="numeric" value={draft.pressingYear} onChange={(event) => setDraft((current) => ({ ...current, pressingYear: event.target.value }))} placeholder="2019" /></div>
                <div className="form-field"><Label htmlFor="discCount">{draft.format === "VHS" ? "Tapes" : "Discs"}</Label><Input id="discCount" type="number" min="1" max="30" inputMode="numeric" value={draft.discCount} onChange={(event) => setDraft((current) => ({ ...current, discCount: event.target.value }))} placeholder="1" /></div>
                <div className="form-field field-wide"><Label htmlFor="extras">Special features <span>one per line</span></Label><Textarea id="extras" rows={4} value={draft.extras} onChange={(event) => setDraft((current) => ({ ...current, extras: event.target.value }))} placeholder="Audio commentary&#10;Deleted scenes&#10;Booklet" /></div>
              </div>
            </div>

            {draft.status === "owned" && <div className="form-section"><span className="form-section-label">Purchase</span><div className="field-grid"><div className="form-field"><Label htmlFor="price">Price paid (AUD)</Label><Input id="price" type="number" min="0" step="0.01" inputMode="decimal" value={draft.price} onChange={(event) => setDraft((current) => ({ ...current, price: event.target.value }))} placeholder="0.00" /></div><div className="form-field"><Label htmlFor="date">Date bought</Label><Input id="date" type="date" value={draft.date} onChange={(event) => setDraft((current) => ({ ...current, date: event.target.value }))} /></div><div className="form-field"><Label htmlFor="store">Bought from</Label><Input id="store" list="store-options" maxLength={60} value={draft.source} onChange={(event) => setDraft((current) => ({ ...current, source: event.target.value }))} placeholder="eBay, Amazon, iMusic…" autoComplete="off" /><datalist id="store-options">{storeOptions.map((store) => <option key={store} value={store} />)}</datalist></div><div className="form-field"><Label htmlFor="worth">Worth now (AUD)</Label><Input id="worth" type="number" min="0" step="0.01" inputMode="decimal" value={draft.value} onChange={(event) => setDraft((current) => ({ ...current, value: event.target.value }))} placeholder="Optional" aria-describedby="worth-hint" /><p id="worth-hint" className="field-hint">What it would sell for today. Used for your collection value.</p></div></div></div>}

            <div className="form-section">
              <span className="form-section-label">Notes &amp; artwork</span>
              <div className="form-field"><Label htmlFor="notes">Notes</Label><Textarea id="notes" rows={3} value={draft.notes} onChange={(event) => setDraft((current) => ({ ...current, notes: event.target.value }))} placeholder="Condition, extras, seller, why you want it…" />{draft.status === "owned" && <small>For its story, photos, storage spot and loans, open the film&rsquo;s page.</small>}</div>
              {draft.title.trim() && <EditionCoverPicker filmId={filmKey(draft.title.trim(), Number(draft.year) || undefined)} value={draft.cover} disabled={isUploadedImage(draft.artworkUrl)} onChange={(cover) => setDraft((current) => ({ ...current, cover }))} />}
              <div className="form-field artwork-field">
                <Label htmlFor="artwork">Your own image <span>optional</span></Label>
                <div className="artwork-upload">
                  {isUploadedImage(draft.artworkUrl) && <img src={draft.artworkUrl} alt="Your uploaded poster" />}
                  <div className="artwork-upload-actions">
                    <input id="artwork" type="file" accept="image/*" className="sr-only" onChange={async (event) => {
                      const file = event.target.files?.[0];
                      event.target.value = "";
                      if (!file) return;
                      try {
                        const dataUrl = await imageFileToDataUrl(file);
                        setUploadError("");
                        setDraft((current) => ({ ...current, artworkUrl: dataUrl }));
                      } catch (error) {
                        setUploadError(error instanceof Error ? error.message : "That image could not be read.");
                      }
                    }} />
                    <Button type="button" variant="outline" size="sm" onClick={() => document.getElementById("artwork")?.click()}>{isUploadedImage(draft.artworkUrl) ? "Replace image" : "Choose image"}</Button>
                    {isUploadedImage(draft.artworkUrl) && <Button type="button" variant="ghost" size="sm" onClick={() => setDraft((current) => ({ ...current, artworkUrl: "" }))}>Remove</Button>}
                  </div>
                </div>
                {uploadError && <small role="alert" className="upload-error">{uploadError}</small>}
                <small>A photo of your actual case, for example. It replaces the cover above. Uploads are shrunk and saved on this device with your collection.</small>
                {draft.title.trim() && <a className="poster-search-link" href={moviePosterDbSearchUrl(draft.title, Number(draft.year) || undefined)} target="_blank" rel="noreferrer">Find posters on MoviePosterDB<ExternalLink aria-hidden="true" /></a>}
              </div>
            </div>
            </details>

            <div className="editor-actions">
              {editingId && <Button type="button" variant="ghost" className="delete-trigger" onClick={() => setDeleteOpen(true)}><Trash2 /> Remove</Button>}
              <div className="editor-actions-right">{/* First in the form, so Enter means this one. */}<Button type="submit" className="order-last">{editingId ? "Save changes" : draft.status === "wanted" ? "Add to wantlist" : "Add to collection"}</Button>{editingId ? <Button type="button" variant="outline" onClick={() => setEditorOpen(false)}>Cancel</Button> : scannedCode ? <Button type="submit" variant="outline" value="scan-next">Add &amp; scan next</Button> : <Button type="submit" variant="outline" value="add-next">Add &amp; next</Button>}</div>
            </div>
          </form>
        </SheetContent>
      </Sheet>

      <CopySheet films={FILM_LIBRARY} item={items.find((item) => item.id === copyId)} places={places} onSave={saveCopy} onClose={() => setCopyId(null)} />

      <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <AlertDialogContent><AlertDialogHeader><AlertDialogTitle>Remove this edition?</AlertDialogTitle><AlertDialogDescription>{draft.title ? `${draft.title} will be removed from your ${draft.status === "wanted" ? "wantlist" : "collection"}.` : "This edition will be removed."}</AlertDialogDescription></AlertDialogHeader><AlertDialogFooter><AlertDialogCancel>Keep it</AlertDialogCancel><AlertDialogAction variant="destructive" onClick={deleteItem}>Remove</AlertDialogAction></AlertDialogFooter></AlertDialogContent>
      </AlertDialog>
    </div>
    </PosterChoiceContext.Provider>
  );
}
