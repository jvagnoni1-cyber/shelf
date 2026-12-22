"use client";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { TRIAL_LIMIT } from "../lib/trial";

// Shown when someone without an account goes to add past the trial.
export function AccountPrompt({ open, count, onClose, onSignUp }: { open: boolean; count: number; onClose: () => void; onSignUp: () => void }) {
  return (
    <Dialog open={open} onOpenChange={(value) => { if (!value) onClose(); }}>
      <DialogContent className="account-prompt">
        <DialogHeader>
          <DialogTitle>Create a free account to keep adding</DialogTitle>
          <DialogDescription>You have {count} films. Without an account Shelf holds up to {TRIAL_LIMIT}.</DialogDescription>
        </DialogHeader>
        <ul>
          <li>Add as many films as you like</li>
          <li>See your collection on your phone and computer</li>
          <li>Follow other collectors and share your shelf</li>
        </ul>
        <p>Everything here comes with you. You choose who sees it.</p>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose}>Not now</Button>
          <Button type="button" onClick={onSignUp}>Create account</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/** "12 of 20 films without an account", above the collection and wantlist. */
export function TrialCount({ count, onSignUp }: { count: number; onSignUp: () => void }) {
  return <p className="trial-count"><span>{count >= TRIAL_LIMIT ? `You have ${count} films. Adding more needs an account.` : `${count} of ${TRIAL_LIMIT} films without an account.`}</span> <button type="button" onClick={onSignUp}>Create a free account</button></p>;
}
