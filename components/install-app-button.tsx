"use client";

import { Check, Copy, Disc3, Download, Ellipsis, EllipsisVertical, Menu, RefreshCw, Share, SquarePlus, X } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { detectInstallPlatform, isEdge, type InstallPlatform } from "@/lib/install-guide";
import { clearInstallPrompt, getInstallPrompt, getRegistration, startPwa, subscribePwa, wasInstalled, type InstallPromptEvent } from "@/lib/pwa";

function appIsInstalled() {
  if (typeof window === "undefined") return false;
  const navigatorWithStandalone = window.navigator as Navigator & { standalone?: boolean };
  return window.matchMedia("(display-mode: standalone)").matches || navigatorWithStandalone.standalone === true;
}

export function InstallAppButton({ disabled = false }: { disabled?: boolean }) {
  const [installPrompt, setInstallPrompt] = useState<InstallPromptEvent | null>(null);
  const [installed, setInstalled] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [platform, setPlatform] = useState<InstallPlatform>("unsupported");
  const [edge, setEdge] = useState(false);
  const [registration, setRegistration] = useState<ServiceWorkerRegistration | null>(null);
  const [updateReady, setUpdateReady] = useState(false);
  const [checking, setChecking] = useState(false);
  const [updateMessage, setUpdateMessage] = useState("");

  useEffect(() => {
    // Browser details exist only after the first render (the server has none).
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reads browser-only state once on mount
    setInstalled(appIsInstalled());
    setPlatform(detectInstallPlatform(window.navigator.userAgent, window.navigator.maxTouchPoints));
    setEdge(isEdge(window.navigator.userAgent));

    startPwa();
    const sync = () => {
      setInstallPrompt(getInstallPrompt());
      if (wasInstalled()) {
        setInstalled(true);
        setHelpOpen(false);
      }
    };
    sync();
    const unsubscribe = subscribePwa(sync);

    let cancelled = false;
    getRegistration().then((reg) => {
      if (cancelled) return;
      if (!reg) {
        if ("serviceWorker" in navigator) setUpdateMessage("Update checks are unavailable while offline.");
        return;
      }
      setRegistration(reg);
      setUpdateReady(Boolean(reg.waiting));
      reg.addEventListener("updatefound", () => {
        const worker = reg.installing;
        worker?.addEventListener("statechange", () => {
          if (worker.state === "installed" && navigator.serviceWorker.controller) setUpdateReady(true);
        });
      });
      reg.update().catch(() => {});
    });
    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, []);

  async function installApp() {
    if (!installPrompt) {
      setHelpOpen(true);
      return;
    }
    await installPrompt.prompt();
    const choice = await installPrompt.userChoice;
    clearInstallPrompt();
    if (choice.outcome === "accepted") setInstalled(true);
  }

  async function checkForUpdate() {
    if (updateReady && registration?.waiting) {
      navigator.serviceWorker.addEventListener("controllerchange", () => window.location.reload(), { once: true });
      registration.waiting.postMessage({ type: "APPLY_UPDATE" });
      return;
    }
    setChecking(true);
    try {
      if (!navigator.onLine) throw new Error("offline");
      await registration?.update();
      // Reload also fetches the latest page when only the catalogue or app code changed.
      window.location.reload();
    } catch {
      // Offline, or online but this address does not answer (for example
      // after the site moved to a new address).
      setUpdateMessage(navigator.onLine
        ? "Shelf couldn’t reach its website from here. If Shelf has moved to a new address, open the new link in your browser and install it from there. Your saved collection is still here."
        : "You’re offline. Your saved collection is still here; try updating when connected.");
      setChecking(false);
    }
  }

  return (
    <>
      <Button type="button" variant="outline" className="update-app-button" onClick={checkForUpdate} disabled={checking || disabled} title="Refresh the app without removing your collection or wantlist">
        <RefreshCw aria-hidden="true" /> <span>{checking ? "Checking…" : updateReady ? "Update ready · Apply" : "Update app"}</span>
      </Button>
      {updateMessage && <span role="status" className="results-note">{updateMessage}</span>}
      {!installed && <Button type="button" variant="outline" className="install-app-button" onClick={installApp} aria-label={installPrompt ? "Install Shelf as an app" : "How to install Shelf as an app"}>
        <Download aria-hidden="true" /> <span>{installPrompt ? "Install app" : "How to install"}</span>
      </Button>}
      <InstallHelpDialog open={helpOpen} onOpenChange={setHelpOpen} platform={platform} edge={edge} />
    </>
  );
}

function InstallHelpDialog({ open, onOpenChange, platform, edge }: { open: boolean; onOpenChange: (open: boolean) => void; platform: InstallPlatform; edge: boolean }) {
  const [copied, setCopied] = useState(false);
  async function copyLink() {
    try {
      await navigator.clipboard.writeText(window.location.origin + "/");
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false);
    }
  }
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="install-dialog">
        <DialogHeader className="install-dialog-heading">
          <span className="install-dialog-icon"><Disc3 aria-hidden="true" /></span>
          <div>
            <DialogTitle>Add Shelf to your home screen</DialogTitle>
            <DialogDescription>{platform === "in-app" ? "First open this page in your phone’s own browser. It takes a few seconds." : "Free, no app store needed. It takes a few seconds."}</DialogDescription>
          </div>
        </DialogHeader>
        <InstallSteps platform={platform} edge={edge} />
        {(platform === "ios-other" || platform === "in-app" || platform === "unsupported") && (
          <Button type="button" variant="outline" className="install-copy-link" onClick={copyLink}>
            {copied ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />} <span>{copied ? "Link copied" : "Copy Shelf’s link"}</span>
          </Button>
        )}
        <DialogFooter showCloseButton />
      </DialogContent>
    </Dialog>
  );
}

// New key (12.30): when the visitor last chose "Not now" on the install bar.
const BANNER_KEY = "disc-archive:install-banner:v1";
const BANNER_QUIET_DAYS = 7;

/** A bar on every page for visitors using Shelf in a browser tab: one tap
 * installs where the browser allows it (Android Chrome, Edge, desktop
 * Chrome), and shows the steps everywhere else (iPhone, Samsung, in-app
 * browsers). Hidden inside the installed app. */
export function InstallBanner({ hidden = false }: { hidden?: boolean }) {
  const [show, setShow] = useState(false);
  const [installPrompt, setInstallPrompt] = useState<InstallPromptEvent | null>(null);
  const [platform, setPlatform] = useState<InstallPlatform>("unsupported");
  const [edge, setEdge] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);

  useEffect(() => {
    const userAgent = window.navigator.userAgent;
    const kind = detectInstallPlatform(userAgent, window.navigator.maxTouchPoints);
    let quietUntil = 0;
    try { quietUntil = Number(localStorage.getItem(BANNER_KEY)) || 0; } catch { /* storage blocked */ }
    // A link opened with ?install shows the bar even after "Not now".
    const asked = new URLSearchParams(window.location.search).has("install");
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reads browser-only state once on mount
    setPlatform(kind);
    setEdge(isEdge(userAgent));
    startPwa();
    const sync = () => {
      setInstallPrompt(getInstallPrompt());
      const done = appIsInstalled() || wasInstalled();
      // Firefox on a computer cannot install at all: no bar there.
      setShow(!done && kind !== "unsupported" && (asked || Date.now() > quietUntil));
      if (done) setHelpOpen(false);
    };
    sync();
    if (asked && kind !== "android-chrome" && kind !== "desktop-chromium" && !appIsInstalled()) setHelpOpen(true);
    return subscribePwa(sync);
  }, []);

  async function install() {
    const prompt = installPrompt;
    if (!prompt) {
      setHelpOpen(true);
      return;
    }
    await prompt.prompt();
    const choice = await prompt.userChoice;
    clearInstallPrompt();
    if (choice.outcome === "accepted") setShow(false);
  }

  function notNow() {
    try { localStorage.setItem(BANNER_KEY, String(Date.now() + BANNER_QUIET_DAYS * 86400000)); } catch { /* storage blocked */ }
    setShow(false);
  }

  return (
    <>
      {show && !hidden && <aside className="install-banner" aria-label="Get the Shelf app">
        <span className="install-banner-icon" aria-hidden="true"><Disc3 /></span>
        <p><strong>Get the Shelf app</strong><span>{platform === "in-app" ? "Open in your browser to install" : "Free · on your home screen · works offline"}</span></p>
        <Button type="button" className="install-banner-go" onClick={install}><Download aria-hidden="true" /> Install</Button>
        <button type="button" className="install-banner-close" onClick={notNow} aria-label="Not now"><X aria-hidden="true" /></button>
      </aside>}
      <InstallHelpDialog open={helpOpen} onOpenChange={setHelpOpen} platform={platform} edge={edge} />
    </>
  );
}

function Key({ children }: { children: ReactNode }) {
  return <span className="install-key">{children}</span>;
}

function Steps({ steps, note }: { steps: ReactNode[]; note?: ReactNode }) {
  return (
    <>
      <ol className="install-steps">
        {steps.map((step, index) => <li key={index}><span className="install-step-number">{index + 1}</span><span>{step}</span></li>)}
      </ol>
      {note && <p className="install-note">{note}</p>}
    </>
  );
}

// Step wording follows each browser's own menu labels.
function InstallSteps({ platform, edge }: { platform: InstallPlatform; edge: boolean }) {
  switch (platform) {
    case "ios-safari":
      return <Steps
        steps={[
          <>Tap Safari’s <Key><Share aria-hidden="true" /> Share</Key> button. It’s in the bar at the bottom (or top) of the screen; if you can’t see it, tap <Key><Ellipsis aria-hidden="true" /></Key> first.</>,
          <>Scroll down the list and tap <Key><SquarePlus aria-hidden="true" /> Add to Home Screen</Key>.</>,
          <>Tap <strong>Add</strong>. Shelf’s icon appears on your home screen.</>,
        ]}
        note="Open Shelf from that icon from now on. It runs full screen and works offline."
      />;
    case "ios-other":
      return <Steps
        steps={[
          <>Tap the <Key><Share aria-hidden="true" /> Share</Key> button in this browser’s address bar.</>,
          <>Tap <Key><SquarePlus aria-hidden="true" /> Add to Home Screen</Key>, then <strong>Add</strong>.</>,
          <>No such option? Copy the link below, open <strong>Safari</strong>, paste it into the address bar, and follow Safari’s steps there.</>,
        ]}
      />;
    case "in-app":
      return <Steps
        steps={[
          <>You’re in a browser built into another app, which can’t add Shelf to your home screen.</>,
          <>Tap that app’s <Key><Ellipsis aria-hidden="true" /></Key> menu and choose <strong>Open in browser</strong> (or <strong>Open in Safari</strong>). Or copy the link below and paste it into Safari or Chrome.</>,
          <>Shelf opens there with a <strong>Get the Shelf app</strong> bar. Tap it and follow the steps.</>,
        ]}
      />;
    case "samsung":
      return <Steps
        steps={[
          <>Tap the <Key><Menu aria-hidden="true" /> menu</Key> button at the bottom of Samsung Internet.</>,
          <>Tap <strong>Add page to</strong>, then <strong>Home screen</strong>.</>,
          <>Tap <strong>Add</strong>.</>,
        ]}
      />;
    case "android-firefox":
      return <Steps
        steps={[
          <>Tap Firefox’s <Key><EllipsisVertical aria-hidden="true" /> menu</Key> button.</>,
          <>Tap <strong>Add app to Home screen</strong> (on some versions it’s under <strong>Add to Home screen</strong>).</>,
          <>Tap <strong>Add</strong>.</>,
        ]}
      />;
    case "android-chrome":
      return <Steps
        steps={[
          <>Tap the browser’s <Key><EllipsisVertical aria-hidden="true" /> menu</Key> button, at the top right (in Edge it’s <Key><Menu aria-hidden="true" /></Key> at the bottom).</>,
          <>In that menu, tap <strong>Add to Home screen</strong> (Edge calls it <strong>Add to phone</strong>).</>,
          <>Choose <strong>Install</strong> if asked, then confirm.</>,
        ]}
        note="If the browser menu has no such option, reload the page once and try again."
      />;
    case "desktop-chromium":
      return edge
        ? <Steps steps={[
          <>Click Edge’s <Key><Ellipsis aria-hidden="true" /> menu</Key> at the top right.</>,
          <>Choose <strong>Apps</strong>, then <strong>Install this site as an app</strong>.</>,
          <>Click <strong>Install</strong>.</>,
        ]} />
        : <Steps steps={[
          <>Click Chrome’s <Key><EllipsisVertical aria-hidden="true" /> menu</Key> at the top right.</>,
          <>Choose <strong>Cast, save and share</strong>, then <strong>Install page as app</strong>.</>,
          <>Click <strong>Install</strong>.</>,
        ]} />;
    case "desktop-safari":
      return <Steps steps={[
        <>In Safari’s menu bar, choose <strong>File</strong>, then <strong>Add to Dock</strong>.</>,
        <>Click <strong>Add</strong>. Shelf opens from the Dock like any app.</>,
      ]} />;
    default:
      return <Steps steps={[
        <>This browser can’t install web apps.</>,
        <>Copy the link below and open it in <strong>Chrome</strong> or <strong>Edge</strong> (on a phone: <strong>Safari</strong> on iPhone, <strong>Chrome</strong> on Android).</>,
        <>Shelf opens there with a <strong>Get the Shelf app</strong> bar. Tap it and follow the steps.</>,
      ]} />;
  }
}
