"use client";

// App-wide install and service-worker state. The service worker is
// registered as soon as the app loads (browsers judge a site installable on
// the first visit), and Chrome's one-off "beforeinstallprompt" event is kept
// so the Install button can use it whenever Settings is opened. An inline
// script in app/layout.tsx catches that event even before this code loads.

export type InstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

type ShelfWindow = Window & { __shelfInstallPrompt?: InstallPromptEvent | null; __shelfInstalled?: boolean };

let installPrompt: InstallPromptEvent | null = null;
let installed = false;
let registration: Promise<ServiceWorkerRegistration | null> | null = null;
let started = false;
const listeners = new Set<() => void>();

function notify() {
  for (const listener of listeners) listener();
}

export function startPwa() {
  if (started || typeof window === "undefined") return;
  started = true;
  const early = window as ShelfWindow;
  installPrompt = early.__shelfInstallPrompt ?? null;
  installed = Boolean(early.__shelfInstalled);
  // Everything is stored on this device, so ask the browser not to clear it
  // when space runs low. Only from the installed app, where Chrome grants it
  // without a prompt.
  if (window.matchMedia?.("(display-mode: standalone)").matches) void navigator.storage?.persist?.().catch(() => undefined);
  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    installPrompt = event as InstallPromptEvent;
    notify();
  });
  window.addEventListener("appinstalled", () => {
    installPrompt = null;
    installed = true;
    notify();
  });
  if ("serviceWorker" in navigator) {
    registration = navigator.serviceWorker.register("/sw.js", { updateViaCache: "none" }).catch(() => null);
    navigator.storage?.persist?.().catch(() => {});
  }
  notify();
}

export function getInstallPrompt() {
  return installPrompt;
}

export function wasInstalled() {
  return installed;
}

export function clearInstallPrompt() {
  installPrompt = null;
  notify();
}

export function getRegistration(): Promise<ServiceWorkerRegistration | null> {
  return registration ?? Promise.resolve(null);
}

export function subscribePwa(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

// Runs in <head> before the app: keeps the install event if it fires early.
export const EARLY_INSTALL_SCRIPT = `window.addEventListener("beforeinstallprompt",function(e){e.preventDefault();window.__shelfInstallPrompt=e;});window.addEventListener("appinstalled",function(){window.__shelfInstallPrompt=null;window.__shelfInstalled=true;});`;
