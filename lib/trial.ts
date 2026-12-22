// Shelf can be tried without an account: this many films, collection and
// wantlist together. What is already saved is never taken away or locked, and
// restoring a backup always works in full.
export const TRIAL_LIMIT = 20;

/** How many more films this device may add; Infinity with an account. */
export function trialRoom(count: number, hasAccount: boolean): number {
  return hasAccount ? Infinity : Math.max(0, TRIAL_LIMIT - count);
}
