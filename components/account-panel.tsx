"use client";

import { Eye, EyeOff, LogOut, RefreshCw } from "lucide-react";
import { useState, type FormEvent } from "react";
import { friendlyError } from "../lib/cloud-client";
import { usernameProblem } from "../lib/cloud-sync";
import type { CloudAccount } from "../lib/use-cloud-account";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Label } from "./ui/label";

export function initialsOf(name: string) {
  return name.split(/[\s_]+/).filter(Boolean).slice(0, 2).map((word) => word[0]?.toUpperCase() ?? "").join("");
}

function since(time: number) {
  if (!time) return "";
  const seconds = Math.round((Date.now() - time) / 1000);
  if (seconds < 60) return "just now";
  const minutes = Math.round(seconds / 60);
  return minutes < 60 ? `${minutes} min ago` : new Date(time).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
}

// Settings > Account: create an account or sign in, then sync status.
export function AccountPanel({ account, localName }: { account: CloudAccount; localName: string }) {
  const [mode, setMode] = useState<"signin" | "signup" | "forgot">("signup");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [username, setUsername] = useState("");
  const [displayName, setDisplayName] = useState(localName);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  if (!account.configured) {
    return (
      <section className="settings-panel account-panel" aria-labelledby="account-title">
        <h2 id="account-title">Account</h2>
        <p>Accounts are being set up. Until then everything stays on this device.</p>
      </section>
    );
  }

  if (account.user && account.recovering) {
    return <NewPasswordPanel account={account} />;
  }

  if (account.user) {
    const profile = account.profile;
    return (
      <section className="settings-panel account-panel" aria-labelledby="account-title">
        <h2 id="account-title">Account</h2>
        <p className="account-who">Signed in as <strong>{profile?.display_name || profile?.username || account.user.email}</strong>{profile && <> · @{profile.username}</>}<br /><span>{account.user.email}</span></p>
        <p className={`account-sync ${account.status}`} role="status">
          {account.status === "syncing" ? "Syncing…" : account.status === "error" ? account.message : account.status === "synced" ? `Synced ${since(account.lastSynced)}. Your collection is the same on every device you sign in on.` : "Waiting to sync."}
        </p>
        {profile && <label className="account-toggle">
          <input type="checkbox" checked={profile.show_worth} onChange={(event) => { void account.saveProfile({ show_worth: event.target.checked }).catch((problem) => setError(friendlyError(problem))); }} />
          <span>Show my collection&rsquo;s worth on my profile</span>
        </label>}
        <p className="account-privacy">People who follow you see your collection, wantlist, shelf and ratings. What you paid, worth of each edition, notes and where you bought stay private.</p>
        {error && <p className="account-error" role="alert">{error}</p>}
        <div className="backup-actions">
          <Button type="button" variant="outline" onClick={() => { void account.syncNow(); }} disabled={account.status === "syncing"}><RefreshCw /> Sync now</Button>
          <Button type="button" variant="outline" onClick={() => { void account.signOut(); }}><LogOut /> Sign out</Button>
        </div>
      </section>
    );
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError("");
    setNotice("");
    const cleanName = username.trim().toLowerCase();
    if (mode === "signup") {
      const problem = usernameProblem(cleanName);
      if (problem) { setError(`Username: ${problem}`); return; }
      if (password.length < 8) { setError("Choose a password of at least 8 characters."); return; }
    }
    setBusy(true);
    try {
      if (mode === "forgot") {
        await account.requestReset(email.trim());
        setNotice(`If ${email.trim()} has a Shelf account, a link to choose a new password is on its way. Open it on this phone. Check your spam folder if it doesn’t arrive in a few minutes.`);
        setMode("signin");
        return;
      }
      if (mode === "signup") {
        const result = await account.signUp(email.trim(), password, cleanName, displayName.trim());
        if (result.confirmEmail) { setNotice("Check your email and open the link to confirm your account, then sign in here."); setMode("signin"); }
      } else await account.signIn(email.trim(), password);
      setPassword("");
    } catch (problem) {
      setError(friendlyError(problem));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="settings-panel account-panel" aria-labelledby="account-title">
      <h2 id="account-title">{mode === "signup" ? "Create your account" : mode === "forgot" ? "Reset your password" : "Sign in"}</h2>
      <p>{mode === "signup" ? "Keep your collection on every device, and follow your friends' shelves. Your collection on this device comes with you." : mode === "forgot" ? "Enter the email you signed up with and we’ll send you a link to choose a new password." : "Sign in to sync this device with your account."}</p>
      {account.linkMessage && <p className="account-error" role="alert">{account.linkMessage}</p>}
      <form className="account-form" onSubmit={submit}>
        {mode === "signup" && <>
          <div className="form-field"><Label htmlFor="account-name">Name</Label><Input id="account-name" value={displayName} maxLength={40} autoComplete="name" onChange={(event) => setDisplayName(event.target.value)} placeholder="Optional" /></div>
          <div className="form-field"><Label htmlFor="account-username">Username</Label><Input id="account-username" value={username} maxLength={20} autoComplete="username" autoCapitalize="none" spellCheck={false} required onChange={(event) => setUsername(event.target.value.toLowerCase().replace(/\s/g, ""))} aria-describedby="account-username-hint" /><p id="account-username-hint" className="field-hint">Your profile link: shelf/@{username || "name"}. Letters, numbers and _.</p></div>
        </>}
        <div className="form-field"><Label htmlFor="account-email">Email</Label><Input id="account-email" type="email" value={email} autoComplete="email" autoCapitalize="none" required onChange={(event) => setEmail(event.target.value)} /></div>
        {mode !== "forgot" && <div className="form-field"><Label htmlFor="account-password">Password</Label>
          <div className="account-password">
            <Input id="account-password" type={showPassword ? "text" : "password"} value={password} minLength={mode === "signup" ? 8 : undefined} autoComplete={mode === "signup" ? "new-password" : "current-password"} required onChange={(event) => setPassword(event.target.value)} />
            <button type="button" onClick={() => setShowPassword((current) => !current)} aria-label={showPassword ? "Hide password" : "Show password"} aria-pressed={showPassword}>{showPassword ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}</button>
          </div>
          {mode === "signin" && <button type="button" className="account-forgot" onClick={() => { setMode("forgot"); setError(""); setNotice(""); }}>Forgot password?</button>}
        </div>}
        {error && <p className="account-error" role="alert">{error}</p>}
        {notice && <p className="account-notice" role="status">{notice}</p>}
        <Button type="submit" disabled={busy}>{busy ? "One moment…" : mode === "signup" ? "Create account" : mode === "forgot" ? "Send reset link" : "Sign in"}</Button>
      </form>
      {mode === "forgot"
        ? <p className="account-switch">Remembered it? <button type="button" onClick={() => { setMode("signin"); setError(""); }}>Back to sign in</button></p>
        : <p className="account-switch">{mode === "signup" ? "Already have an account?" : "New to Shelf?"} <button type="button" onClick={() => { setMode(mode === "signup" ? "signin" : "signup"); setError(""); }}>{mode === "signup" ? "Sign in" : "Create an account"}</button></p>}
    </section>
  );
}

// Opened from the reset email: already signed in by the link, so only the
// new password is asked for.
function NewPasswordPanel({ account }: { account: CloudAccount }) {
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function submit(event: FormEvent) {
    event.preventDefault();
    setError("");
    if (password.length < 8) { setError("Choose a password of at least 8 characters."); return; }
    setBusy(true);
    try {
      await account.choosePassword(password);
    } catch (problem) {
      setError(friendlyError(problem));
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="settings-panel account-panel" aria-labelledby="account-title">
      <h2 id="account-title">Choose a new password</h2>
      <p>For {account.user?.email}. You’ll use it to sign in on every device.</p>
      <form className="account-form" onSubmit={submit}>
        <div className="form-field"><Label htmlFor="account-new-password">New password</Label>
          <div className="account-password">
            <Input id="account-new-password" type={show ? "text" : "password"} value={password} minLength={8} autoComplete="new-password" required autoFocus onChange={(event) => setPassword(event.target.value)} />
            <button type="button" onClick={() => setShow((current) => !current)} aria-label={show ? "Hide password" : "Show password"} aria-pressed={show}>{show ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}</button>
          </div>
        </div>
        {error && <p className="account-error" role="alert">{error}</p>}
        <Button type="submit" disabled={busy}>{busy ? "One moment…" : "Save new password"}</Button>
      </form>
    </section>
  );
}
