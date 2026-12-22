"use client";
// Shown once to a new account: what the screens mean, then a few ways to get
// going. A few short steps; every step can be skipped.
import { useState } from "react";
import { PrivacyChoices, usePrivacy } from "./privacy-choices";
import { Bookmark, CirclePlus, Disc3, FileSpreadsheet, Home as HomeIcon, LibraryBig, Palette, ScanBarcode, Star, UserPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";

// New key (12.34): account ids that have seen the welcome on this device.
const WELCOME_KEY = "disc-archive:welcome:v1";

export function welcomeSeen(userId: string) {
  try { return (JSON.parse(localStorage.getItem(WELCOME_KEY) ?? "[]") as string[]).includes(userId); } catch { return true; }
}

export function markWelcomeSeen(userId: string) {
  try {
    const seen = JSON.parse(localStorage.getItem(WELCOME_KEY) ?? "[]") as string[];
    if (!seen.includes(userId)) localStorage.setItem(WELCOME_KEY, JSON.stringify([...seen, userId].slice(-20)));
  } catch { /* Shown again next time; harmless. */ }
}

export type WelcomeAction = "scan" | "add" | "import" | "friends" | "style";

export function Welcome({ open, name, userId, onClose, onAction }: { open: boolean; name: string; userId?: string; onClose: () => void; onAction: (action: WelcomeAction) => void }) {
  const [step, setStep] = useState(0);
  const privacy = usePrivacy(open ? userId : undefined);
  // The privacy step is there once the database can keep the choices.
  const pages = ["bar", "profile", ...(privacy.value && privacy.value !== "unavailable" ? ["privacy"] : []), "start"];
  const steps = pages.length;
  const page = pages[Math.min(step, steps - 1)];
  const close = () => { setStep(0); onClose(); };
  const act = (action: WelcomeAction) => { setStep(0); onAction(action); };

  return (
    <Dialog open={open} onOpenChange={(value) => { if (!value) close(); }}>
      <DialogContent className="welcome-dialog" aria-describedby="welcome-lead">
        {page === "bar" && <>
          <span className="welcome-mark" aria-hidden="true"><Disc3 /></span>
          <DialogTitle className="welcome-title">Welcome to Shelf{name ? `, ${name}` : ""}</DialogTitle>
          <DialogDescription id="welcome-lead" className="welcome-lead">Your physical film collection, in your pocket. Here&rsquo;s the bar at the bottom of the screen:</DialogDescription>
          <ul className="welcome-list">
            <li><HomeIcon aria-hidden="true" /><span><strong>Home</strong> News, sales and what your friends added.</span></li>
            <li><Disc3 aria-hidden="true" /><span><strong>Collection</strong> The editions you own.</span></li>
            <li><CirclePlus aria-hidden="true" /><span><strong>Add</strong> A film by name, or scan its barcode with <ScanBarcode className="welcome-inline" aria-label="the scan button" /> at the top.</span></li>
            <li><Bookmark aria-hidden="true" /><span><strong>Wantlist</strong> Films you&rsquo;re hunting for.</span></li>
            <li><LibraryBig aria-hidden="true" /><span><strong>Library</strong> Thousands of films on disc to browse and add.</span></li>
          </ul>
        </>}
        {page === "profile" && <>
          <DialogTitle className="welcome-title">Reading a profile</DialogTitle>
          <DialogDescription id="welcome-lead" className="welcome-lead">Every profile, yours and your friends&rsquo;, shows the same figures:</DialogDescription>
          <dl className="welcome-terms">
            <div><dt>Collected</dt><dd>Editions owned. A film on DVD and 4K counts twice.</dd></div>
            <div><dt>Wanted</dt><dd>Films on the wantlist.</dd></div>
            <div><dt><Star aria-hidden="true" /> Edition rating</dt><dd>How good the copies are: picture, extras, packaging and condition. Stars rate the edition, not the film.</dd></div>
            <div><dt>Worth</dt><dd>What the collection is worth, from the values you enter. Private unless you choose to show it.</dd></div>
            <div><dt>Top ten</dt><dd>Up to ten favourites, shown spines-out on your shelf.</dd></div>
          </dl>
          <p className="welcome-note">What you paid, notes and where you bought things are never shown to anyone.</p>
        </>}
        {page === "privacy" && <>
          <DialogTitle className="welcome-title">Who can see what</DialogTitle>
          <DialogDescription id="welcome-lead" className="welcome-lead">Your lists start private. Turn on what you&rsquo;d like other collectors to see. You can change this any time in Settings.</DialogDescription>
          <PrivacyChoices privacy={privacy} />
        </>}
        {page === "start" && <>
          <DialogTitle className="welcome-title">Get started</DialogTitle>
          <DialogDescription id="welcome-lead" className="welcome-lead">Pick one now, or do it any time later.</DialogDescription>
          <div className="welcome-actions">
            <button type="button" onClick={() => act("scan")}><ScanBarcode aria-hidden="true" /><span><strong>Scan a disc</strong><small>Point the camera at the barcode</small></span></button>
            <button type="button" onClick={() => act("add")}><CirclePlus aria-hidden="true" /><span><strong>Add a film by name</strong><small>Search the library</small></span></button>
            <button type="button" onClick={() => act("import")}><FileSpreadsheet aria-hidden="true" /><span><strong>Import a list</strong><small>From a spreadsheet or another app</small></span></button>
            <button type="button" onClick={() => act("friends")}><UserPlus aria-hidden="true" /><span><strong>Find friends</strong><small>Follow their shelves</small></span></button>
            <button type="button" onClick={() => act("style")}><Palette aria-hidden="true" /><span><strong>Choose your shelf style</strong><small>How your spines look</small></span></button>
          </div>
        </>}
        <div className="welcome-foot">
          <span className="welcome-dots" role="img" aria-label={`Step ${step + 1} of ${steps}`}>{Array.from({ length: steps }, (_, index) => <span key={index} className={index === step ? "on" : ""} />)}</span>
          {step < steps - 1
            ? <><button type="button" className="welcome-skip" onClick={close}>Skip</button><Button type="button" onClick={() => setStep(step + 1)}>Next</Button></>
            : <><button type="button" className="welcome-skip" onClick={() => setStep(step - 1)}>Back</button><Button type="button" onClick={close}>Start exploring</Button></>}
        </div>
      </DialogContent>
    </Dialog>
  );
}
