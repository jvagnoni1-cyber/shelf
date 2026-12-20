// Works out how this browser installs a web app, so the install dialog can give
// steps for the browser actually in use. Pure functions, so they can be tested.

export type InstallPlatform =
  | "ios-safari" // iPhone or iPad, Safari: Share > Add to Home Screen
  | "ios-other" // iPhone or iPad, Chrome/Edge/Firefox: their Share button, or Safari
  | "in-app" // a browser inside another app (Instagram, Facebook...): open in a real browser
  | "android-chrome" // Chrome, Edge, Brave, Opera on Android: menu > Add to Home screen
  | "samsung" // Samsung Internet: menu > Add page to > Home screen
  | "android-firefox" // Firefox on Android: menu > Install / Add to Home screen
  | "desktop-chromium" // Chrome or Edge on a computer: install icon in the address bar
  | "desktop-safari" // Safari on a Mac: File > Add to Dock
  | "unsupported"; // e.g. Firefox on a computer

export function detectInstallPlatform(userAgent: string, maxTouchPoints = 0): InstallPlatform {
  const ua = userAgent || "";
  // iPadOS reports itself as a Mac; touch support gives it away.
  const isIos = /iPhone|iPad|iPod/i.test(ua) || (/Macintosh/i.test(ua) && maxTouchPoints > 1);
  const inApp = /FBAN|FBAV|FB_IAB|Instagram|Line\/|Snapchat|TikTok|musical_ly|Twitter|LinkedInApp|Pinterest|GSA\//i.test(ua);
  if (inApp) return "in-app";
  if (isIos) return /CriOS|FxiOS|EdgiOS|OPiOS|DuckDuckGo|Brave/i.test(ua) ? "ios-other" : "ios-safari";
  if (/Android/i.test(ua)) {
    if (/SamsungBrowser/i.test(ua)) return "samsung";
    if (/Firefox/i.test(ua)) return "android-firefox";
    return "android-chrome";
  }
  if (/Edg\/|Chrome\/|Chromium\//i.test(ua) && !/OPR\//i.test(ua)) return "desktop-chromium";
  if (/Safari\//i.test(ua) && /Macintosh/i.test(ua)) return "desktop-safari";
  return "unsupported";
}

export function isEdge(userAgent: string) {
  return /Edg\//i.test(userAgent || "");
}
