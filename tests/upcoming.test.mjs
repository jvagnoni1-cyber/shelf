import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { loadModule } from "../scripts/import-tmdb.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const { upcomingFrom, releaseDate, mergeUpcoming, isAhead, dateText, byMonth } = loadModule(path.join(root, "lib", "upcoming.ts"));
const { labelOf, upcomingIn } = loadModule(path.join(root, "worker", "news.ts"));
const plain = (value) => JSON.parse(JSON.stringify(value));
const entry = (title, text, date = "2026-12-15T10:00:00.000Z") => ({ title, text, date, url: "https://www.blu-ray.com/news/?id=1" });
const read = (...args) => plain(upcomingFrom(entry(...args), labelOf));
const when = (text, day = "2026-12-15") => plain(releaseDate(text, new Date(day)));

test("release dates are read as exactly as they are given", () => {
  const market = (rest) => `The release is scheduled to arrive on the market ${rest}.`;
  assert.deepEqual(when(market("on February 22")), { when: "2027-02-22" }, "the next February");
  assert.deepEqual(when(market("on December 29")), { when: "2026-12-29" });
  assert.deepEqual(when("The film will be available for purchase on February 9th, 2027."), { when: "2027-02-09" });
  assert.deepEqual(when(market("in late March, 2027")), { when: "2027-03", part: "Late" });
  assert.deepEqual(when(market("in January, 2027")), { when: "2027-01" });
  assert.deepEqual(when(market("in early 2027")), { when: "2027", part: "Early" });
  assert.deepEqual(when(market("in the first half of 2027")), { when: "2027", part: "Early" });
  assert.deepEqual(when(market("early next year")), { when: "2027", part: "Early" });
  assert.equal(when("The 4K restoration will begin screening on January 1 at Film Forum."), null, "a cinema run is not a disc");
  assert.equal(when("The Blu-ray is now available for purchase."), null);
});

test("one announcement can date one film or a whole month's list", () => {
  assert.deepEqual(read("Carny Blu-ray (UPDATED)", "Fun City Editions is preparing a Blu-ray release of Robert Kaylor's Carny (1980), starring Gary Busey. The release is scheduled to arrive on the market on March 2.").map((disc) => [disc.title, disc.year, disc.label, disc.when, disc.uhd]), [["Carny", 1980, "Fun City", "2027-03-02", false]]);
  assert.deepEqual(read("Criterion Announces March Releases", "The Criterion Collection has announced its March batch of release. They are: Gunman's Walk (1958), The Shining (1980), and Bottle Rocket (1996).").map((disc) => [disc.title, disc.year, disc.label, disc.when]), [["Gunman's Walk", 1958, "Criterion", "2027-03"], ["The Shining", 1980, "Criterion", "2027-03"], ["Bottle Rocket", 1996, "Criterion", "2027-03"]]);
  const imprint = read("Imprint Films Announces New Asian Releases", "Australian label Imprint Films has informed us that it will add multiple new Asian titles to its catalog. They are: The Big Heat (1988), Directed By... Shinya Tsukamoto (2014-2023), and The Shadow's Edge (2025). All titles are scheduled to arrive on the market in early February 2027.");
  assert.deepEqual(imprint.map((disc) => [disc.title, disc.label, disc.australian, disc.when, disc.part]), [["The Big Heat", "Imprint", true, "2027-02", "Early"], ["Directed By... Shinya Tsukamoto", "Imprint", true, "2027-02", "Early"], ["The Shadow's Edge", "Imprint", true, "2027-02", "Early"]]);
  assert.equal(read("Crime Wave (1985) Blu-ray", "Canadian International Pictures (CIP) will release Crime Wave (1985). The release is scheduled to arrive on the market on January 26.")[0].label, "Canadian International Pictures");
  assert.deepEqual(read("This Week on Blu-ray: December 21-27", "For the week of December 27th, Neon will release Hope (2026) on Blu-ray on December 27."), []);
  assert.deepEqual(read("Kino: Metropolis Heading Back to Cinemas", "Kino Lorber will celebrate Metropolis (1927) with theatrical screenings in early 2027."), []);
});

test("the feed is read to its end, past the shortened summary", () => {
  const cast = "A Long Cast Name, ".repeat(20);
  const xml = `<rss><item><title>Mystic River 4K Blu-ray</title><link>https://www.blu-ray.com/news/?id=9</link><description>&lt;i&gt;Warner Bros. Home Entertainment is preparing Mystic River (2003), starring ${cast}and more. The release is scheduled to arrive on the market on February 16.&lt;/i&gt;... Read full article at Blu-ray.com</description><pubDate>Fri, 11 Dec 2026 10:00:00 -0500</pubDate></item></rss>`;
  assert.deepEqual(plain(upcomingIn(xml, Date.parse("2026-12-22"))).map((disc) => [disc.title, disc.year, disc.when, disc.uhd]), [["Mystic River", 2003, "2027-02-16", true]]);
});

test("old and new announcements merge, exact dates win, past ones go", () => {
  const disc = (id, whenText, extra = {}) => ({ id, title: id, label: "Arrow", australian: false, uhd: false, when: whenText, url: "https://x/", announced: "2026-12-01", ...extra });
  const merged = plain(mergeUpcoming([[disc("a", "2027", { part: "Early", uhd: true, announced: "2026-12-20" }), disc("b", "2027-02-10")], [disc("a", "2027-03"), disc("b", "2027-02-03", { announced: "2026-11-01" }), disc("c", "2026-12-21"), disc("d", "2026-12"), { id: "bad", title: "Bad", when: "2027", url: "javascript:alert(1)" }, null]], "2026-12-22"));
  assert.deepEqual(merged.map((entry) => [entry.id, entry.when, entry.uhd]), [["d", "2026-12", false], ["b", "2027-02-10", false], ["a", "2027-03", true]]);
  assert.equal(isAhead({ when: "2027", part: "Early" }, "2027-08-01"), false);
  assert.deepEqual([dateText({ when: "2027-02-16" }), dateText({ when: "2027-03", part: "Late" }), dateText({ when: "2027-03" }), dateText({ when: "2027", part: "Early" })], ["16 Feb", "Late Mar", "March", "Early 2027"]);
  assert.deepEqual(plain(byMonth(merged)).map((group) => group.name), ["December 2026", "February 2027", "March 2027"]);
});
