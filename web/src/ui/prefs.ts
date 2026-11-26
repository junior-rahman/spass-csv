import { DEFAULT_FORMAT, isFormatId, type FormatId } from "../lib";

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
