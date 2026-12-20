"use client";

import { Disc3, Download, RefreshCw } from "lucide-react";
import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

function appIsInstalled() {
  if (typeof window === "undefined") return false;
  const navigatorWithStandalone = window.navigator as Navigator & { standalone?: boolean };
  return window.matchMedia("(display-mode: standalone)").matches || navigatorWithStandalone.standalone === true;
}

export function InstallAppButton({ disabled = false }: { disabled?: boolean }) {
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [installed, setInstalled] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [isIos, setIsIos] = useState(false);
  const [registration, setRegistration] = useState<ServiceWorkerRegistration | null>(null);
  const [updateReady, setUpdateReady] = useState(false);
  const [checking, setChecking] = useState(false);
  const [updateMessage, setUpdateMessage] = useState("");

  useEffect(() => {
    setInstalled(appIsInstalled());
    setIsIos(/iphone|ipad|ipod/i.test(window.navigator.userAgent));

    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js", { updateViaCache: "none" }).then((reg) => {
        setRegistration(reg);
        setUpdateReady(Boolean(reg.waiting));
        reg.addEventListener("updatefound", () => {
          const worker = reg.installing;
          worker?.addEventListener("statechange", () => {
            if (worker.state === "installed" && navigator.serviceWorker.controller) setUpdateReady(true);
          });
        });
        reg.update().catch(() => {});
      }).catch(() => setUpdateMessage("Update checks are unavailable while offline."));
      navigator.storage?.persist?.().catch(() => {});
    }

    const handleInstallPrompt = (event: Event) => {
      event.preventDefault();
      setInstallPrompt(event as BeforeInstallPromptEvent);
    };
    const handleInstalled = () => {
      setInstalled(true);
      setInstallPrompt(null);
      setHelpOpen(false);
    };

    window.addEventListener("beforeinstallprompt", handleInstallPrompt);
    window.addEventListener("appinstalled", handleInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", handleInstallPrompt);
      window.removeEventListener("appinstalled", handleInstalled);
    };
  }, []);

  async function installApp() {
    if (!installPrompt) {
      setHelpOpen(true);
      return;
    }
    await installPrompt.prompt();
    const choice = await installPrompt.userChoice;
    setInstallPrompt(null);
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
      setUpdateMessage("You’re offline. Your saved collection is still here; try updating when connected.");
      setChecking(false);
    }
  }

  return (
    <>
      <Button type="button" variant="outline" className="update-app-button" onClick={checkForUpdate} disabled={checking || disabled} title="Refresh the app without removing your collection or wantlist">
        <RefreshCw aria-hidden="true" /> <span>{checking ? "Checking…" : updateReady ? "Update ready · Apply" : "Update app"}</span>
      </Button>
      {updateMessage && <span role="status" className="results-note">{updateMessage}</span>}
      {!installed && <Button type="button" variant="outline" className="install-app-button" onClick={installApp} aria-label="Install Shelf as an app">
        <Download aria-hidden="true" /> <span>Install app</span>
      </Button>}
      <Dialog open={helpOpen} onOpenChange={setHelpOpen}>
        <DialogContent className="install-dialog">
          <DialogHeader className="install-dialog-heading">
            <span className="install-dialog-icon"><Disc3 aria-hidden="true" /></span>
            <div>
              <DialogTitle>Install Shelf</DialogTitle>
              <DialogDescription>Put the catalogue on your home screen and open it like a normal app.</DialogDescription>
            </div>
          </DialogHeader>
          <ol className="install-steps">
            {isIos ? (
              <>
                <li><span className="install-step-number">1</span><span>Open this page in Safari and tap the Share button.</span></li>
                <li><span className="install-step-number">2</span><span>Scroll down and choose <strong>Add to Home Screen</strong>.</span></li>
                <li><span className="install-step-number">3</span><span>Tap <strong>Add</strong> to install Shelf.</span></li>
              </>
            ) : (
              <>
                <li><span className="install-step-number">1</span><span>Open your browser menu.</span></li>
                <li><span className="install-step-number">2</span><span>Choose <strong>Install app</strong> or <strong>Add to Home screen</strong>.</span></li>
                <li><span className="install-step-number">3</span><span>Confirm to install Shelf.</span></li>
              </>
            )}
          </ol>
          <DialogFooter showCloseButton />
        </DialogContent>
      </Dialog>
    </>
  );
}
