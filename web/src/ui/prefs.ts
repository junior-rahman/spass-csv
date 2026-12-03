import { DEFAULT_FORMAT, isFormatId, type FormatId } from "../lib";
import { TERMS_VERSION } from "./legal";

export const FORMAT_KEY = "passtocsv.format";

export function loadFormat(): FormatId {
  try {
    const stored = globalThis.localStorage?.getItem(FORMAT_KEY);
    return isFormatId(stored) ? stored : DEFAULT_FORMAT;
  } catch {
    return DEFAULT_FORMAT;
  }
}

export function storeFormat(format: FormatId): void {
  try {
    globalThis.localStorage?.setItem(FORMAT_KEY, format);
  } catch {
    // storage blocked; default applies next time
  }
}

/** First-run walkthrough: shown once, re-openable from the menu (How it works). */
export const WALKTHROUGH_KEY = "passtocsv.walkthrough-seen";

/** True when the walkthrough was already shown. Blocked storage counts as seen (never nag on every launch). */
export function walkthroughSeen(): boolean {
  try {
    const storage = globalThis.localStorage;
    return storage ? storage.getItem(WALKTHROUGH_KEY) === "1" : true;
  } catch {
    return true;
  }
}

export function markWalkthroughSeen(): void {
  try {
    globalThis.localStorage?.setItem(WALKTHROUGH_KEY, "1");
  } catch {
    // storage blocked; walkthroughSeen() already reports true
  }
}

/** Terms of Use: value is the version last agreed to (a new version re-prompts). */
export const TERMS_KEY = "passtocsv.terms";

/** The only keys wipe must keep (vault data is never written here). */
export const SETTINGS_KEYS = [FORMAT_KEY, WALKTHROUGH_KEY, TERMS_KEY] as const;

/** True only when the current terms version was accepted. Blocked storage does not count (re-prompt). */
export function termsAccepted(): boolean {
  try {
    return globalThis.localStorage?.getItem(TERMS_KEY) === TERMS_VERSION;
  } catch {
    return false;
  }
}

export function acceptTerms(): void {
  try {
    globalThis.localStorage?.setItem(TERMS_KEY, TERMS_VERSION);
  } catch {
    // storage blocked; termsAccepted() stays false and the next launch asks again
  }
}

/** Clear sessionStorage and any localStorage keys that are not settings (vault data is not stored). */
export function resetNonSettingsStorage(): void {
  try { globalThis.sessionStorage?.clear(); } catch { /* ignore */ }
  try {
    const storage = globalThis.localStorage;
    if (!storage) return;
    const keep = new Set<string>(SETTINGS_KEYS);
    const remove: string[] = [];
    for (let i = 0; i < storage.length; i++) {
      const key = storage.key(i);
      if (key && !keep.has(key)) remove.push(key);
    }
    for (const key of remove) storage.removeItem(key);
  } catch { /* ignore */ }
}
