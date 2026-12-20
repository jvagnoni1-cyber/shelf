import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { loadModule } from "../scripts/import-tmdb.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const { detectInstallPlatform } = loadModule(path.join(root, "lib", "install-guide.ts"));

const UA = {
  iphoneSafari: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1",
  iphoneChrome: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/138.0.7204.119 Mobile/15E148 Safari/604.1",
  ipadDesktopMode: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Safari/605.1.15",
  instagram: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Instagram 390.0.0.28.85",
  androidChrome: "Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/138.0.0.0 Mobile Safari/537.36",
  samsung: "Mozilla/5.0 (Linux; Android 14; SM-S921B) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/27.0 Chrome/125.0.0.0 Mobile Safari/537.36",
  androidFirefox: "Mozilla/5.0 (Android 14; Mobile; rv:139.0) Gecko/139.0 Firefox/139.0",
  macChrome: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/138.0.0.0 Safari/537.36",
  winEdge: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/138.0.0.0 Safari/537.36 Edg/138.0.0.0",
  winFirefox: "Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:139.0) Gecko/20100101 Firefox/139.0",
};

test("install steps follow the browser in use", () => {
  assert.equal(detectInstallPlatform(UA.iphoneSafari, 5), "ios-safari");
  assert.equal(detectInstallPlatform(UA.iphoneChrome, 5), "ios-other");
  assert.equal(detectInstallPlatform(UA.ipadDesktopMode, 5), "ios-safari");
  assert.equal(detectInstallPlatform(UA.ipadDesktopMode, 0), "desktop-safari");
  assert.equal(detectInstallPlatform(UA.instagram, 5), "in-app");
  assert.equal(detectInstallPlatform(UA.androidChrome, 5), "android-chrome");
  assert.equal(detectInstallPlatform(UA.samsung, 5), "samsung");
  assert.equal(detectInstallPlatform(UA.androidFirefox, 5), "android-firefox");
  assert.equal(detectInstallPlatform(UA.macChrome, 0), "desktop-chromium");
  assert.equal(detectInstallPlatform(UA.winEdge, 0), "desktop-chromium");
  assert.equal(detectInstallPlatform(UA.winFirefox, 0), "unsupported");
});
