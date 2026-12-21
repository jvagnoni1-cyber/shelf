import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { loadModule } from "../scripts/import-tmdb.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const csv = loadModule(path.join(root, "lib", "csv-import.ts"));
const barcode = loadModule(path.join(root, "lib", "barcode-match.ts"));
const plain = (value) => JSON.parse(JSON.stringify(value));
const read = (text) => { const cells = csv.parseCsv(text); const { map, hasHeadings } = csv.detectColumns(cells); return plain(csv.rowsFromCsv(cells, map, hasHeadings)); };

test("CSV cells: quotes, commas, line breaks, semicolons, tabs", () => {
  assert.deepEqual(plain(csv.parseCsv('\uFEFFTitle,Notes\r\n"Crouching Tiger, Hidden Dragon","Said ""wow""\ntwice"\r\n\r\nJaws,\n')),
    [["Title", "Notes"], ["Crouching Tiger, Hidden Dragon", 'Said "wow"\ntwice'], ["Jaws", ""]]);
  assert.deepEqual(plain(csv.parseCsv("Titel;Jahr\nM;1931")), [["Titel", "Jahr"], ["M", "1931"]]);
  assert.deepEqual(plain(csv.parseCsv("Title\tYear\nHeat\t1995")), [["Title", "Year"], ["Heat", "1995"]]);
});

test("headings from different apps are understood", () => {
  const own = read("Shelf #,Title,Year,Director,Genre,My rating,Format,Packaging,Edition,Region,Label,Country,Pressing year,Discs,Special features,Price paid (AUD),Worth now (AUD),Condition,Bought from,Date bought,Notes,Cover\n1,Heat,1995,Michael Mann,Crime,4.5,4K UHD,Steelbook,,B,,,,2,,$59.95,70,Second-hand,eBay,2025-02-01,Great,");
  assert.equal(own[0].title, "Heat");
  assert.equal(own[0].format, "4K UHD");
  assert.equal(own[0].packaging, "Steelbook");
  assert.equal(own[0].price, 59.95);
  assert.equal(own[0].value, 70);
  assert.equal(own[0].condition, "used");
  assert.equal(own[0].source, "eBay");
  assert.equal(own[0].date, "2025-02-01");
  assert.equal(own[0].rating, 4.5);
  assert.equal(own[0].discs, "2");
  const letterboxd = read("Date,Name,Year,Letterboxd URI,Rating\n2024-01-02,Past Lives,2023,https://boxd.it/x,4.5");
  assert.equal(letterboxd[0].title, "Past Lives");
  assert.equal(letterboxd[0].year, 2023);
  assert.equal(letterboxd[0].rating, 4.5);
  const clz = read("Title,Format,Release Year,Barcode,Studio,Purchase Price,Purchase Date,Owned\nAlien,Blu-ray 4K,1979,883929029723,20th Century,A$29.99,14/03/2025,Wishlist");
  assert.equal(clz[0].format, "4K UHD");
  assert.equal(clz[0].year, 1979);
  assert.equal(clz[0].barcode, "0883929029723");
  assert.equal(clz[0].label, "20th Century");
  assert.equal(clz[0].price, 29.99);
  assert.equal(clz[0].date, "2025-03-14");
  assert.equal(clz[0].status, "wanted");
});

test("a list of titles with no headings still imports", () => {
  const rows = read("Seven Samurai,1954\nThe New World,2005\nAlien (1979) [4K Steelbook]");
  assert.deepEqual(rows.map((row) => [row.title, row.year, row.format, row.packaging]), [["Seven Samurai", 1954, "Blu-ray", "Standard"], ["The New World", 2005, "Blu-ray", "Standard"], ["Alien", 1979, "4K UHD", "Steelbook"]]);
  assert.equal(read("Title\n\"New York, New York\"")[0].title, "New York, New York", "plain titles are kept exactly");
  assert.equal(read("Title\n,\nJaws").length, 1, "rows without a title are dropped");
});

test("money, dates, ratings", () => {
  assert.equal(csv.moneyFrom("$1,024.50"), 1024.5);
  assert.equal(csv.moneyFrom("24,99 €"), 24.99);
  assert.equal(csv.moneyFrom("free"), undefined);
  assert.equal(csv.dateFrom("3/4/2025"), "2025-04-03", "day first when unsure");
  assert.equal(csv.dateFrom("12/25/2024"), "2024-12-25", "month first when it must be");
  assert.equal(csv.dateFrom("Mar 14, 2025"), "2025-03-14");
  assert.equal(csv.dateFrom("14 March 2025"), "2025-03-14");
  assert.equal(csv.dateFrom("soon"), "");
  assert.equal(read("Title,Rating\nA,8")[0].rating, 4, "out of 10");
  assert.equal(read("Title,Rating\nA,85")[0].rating, 4.5, "out of 100");
});

test("rows are matched to the library, and duplicates are skipped", () => {
  const films = [
    { title: "Dune", year: 1984, director: "David Lynch", genre: "Sci-Fi" },
    { title: "Dune", year: 2021, director: "Denis Villeneuve", genre: "Sci-Fi", discs: ["4K"] },
    { title: "The Thing", year: 1982, director: "John Carpenter", genre: "Horror" },
    { title: "Birdman or (The Unexpected Virtue of Ignorance)", year: 2014, director: "Alejandro G. Iñárritu", genre: "Comedy" },
  ];
  const rows = read("Title,Year,Format\nDune,1984,DVD\nDune,,4K\nThing,,Blu-ray\nThe Thing,1982,Blu-ray\nBirdman or (The Unexpected Virtue of Ignorance),,Blu-ray\nMy Home Movie,2001,DVD\nDune,2021,4K UHD");
  const plan = plain(csv.planImport(rows, films, [{ status: "owned", title: "Dune", year: 2021, format: "4K UHD" }], "owned"));
  assert.equal(plan[0].film.director, "David Lynch");
  assert.equal(plan[1].film.year, 1984, "no year: the first film of that name in the library");
  assert.equal(plan[1].guessed, true);
  assert.equal(plan[2].film.title, "The Thing");
  assert.equal(plan[2].skip, undefined);
  assert.equal(plan[3].skip, "repeat", "the same edition twice in the file");
  const fuller = plain(csv.planImport(read("Title,Year,Price paid\nJaws,1975,\nJaws,1975,$20"), [], [], "owned"));
  assert.deepEqual(fuller.map((entry) => entry.skip), ["repeat", undefined], "the row with more filled in wins");
  assert.equal(plan[4].film.year, 2014, "a title with brackets matches as written");
  assert.equal(plan[5].film, undefined);
  assert.equal(plan[6].skip, "already");
});

test("film names with ordinary words are not cut short", () => {
  assert.equal(barcode.filmOfProduct("The New World").title, "The New World");
  assert.equal(barcode.filmOfProduct("Alien - Limited Edition [Blu-ray]").title, "Alien");
});
