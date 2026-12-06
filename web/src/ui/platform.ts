import { asBuffer, base64ToBytes } from "../lib/bytes";

/** Android injects `passBridge` via WebViewCompat.addWebMessageListener, origin-gated to the asset host. */
interface WebMessageBridge {
  postMessage(message: string): void;
  onmessage: ((event: { data: string }) => void) | null;
}

/** iOS injects `webkit.messageHandlers.spccBridge` via WKScriptMessageHandlerWithReply, origin-gated to spcc://app. */
interface IosMessageBridge {
  postMessage(message: unknown): Promise<unknown>;
}

export type StoreKind = "play" | "appstore";

/** The only links the app ever opens, and only when the user taps Share or Rate. */
export const APP_ID = "com.jrrahman.passtocsv";
export const LISTING_URL = `https://play.google.com/store/apps/details?id=${APP_ID}`;
export const SHARE_TITLE = "Spcc: export to CSV";
export const SHARE_TEXT = "Spcc converts a Samsung Pass .spass export to CSV for your password manager, offline on your phone.";

/**
 * opened: another screen took over (Android share sheet, Play review, Play listing, a new tab); the page will
 * usually be hidden for a while. shared / copied / cancelled / failed: the web share flow already finished.
 */
export type ExternalResult = "opened" | "shared" | "copied" | "cancelled" | "failed";

export interface Platform {
  /** Which native store copy applies (defaults to "play"). */
  store?: StoreKind;
  /** Resolves true only after the file was actually written. */
  save(fileName: string, csv: string): Promise<boolean>;
  /** Native file picker when <input type="file"> is replaced by a bridge (iOS). */
  pickFile?(): Promise<File | null>;
  /** Leave the app after the user confirmed "Leave and clear?" (Android: hand Back to the system). */
  leave?(): void;
  /** Share the store listing link. Absent = no Share entry. */
  share?(): Promise<ExternalResult>;
  /** Rate the app. Absent = no Rate entry. */
  rate?(): Promise<ExternalResult>;
  /** Menu label for rate(): Android uses Play In-App Review, the web links the listing. */
  rateLabel?: string;
  /** Leave / Change file: native shells clear WebView cache and any unsaved CSV. */
  purge?(): void;
}

function bridge(): WebMessageBridge | null {
  const candidate = (globalThis as unknown as { passBridge?: WebMessageBridge }).passBridge;
  return candidate && typeof candidate.postMessage === "function" ? candidate : null;
}

function iosBridge(): IosMessageBridge | null {
  const wk = (globalThis as unknown as { webkit?: { messageHandlers?: { spccBridge?: IosMessageBridge } } }).webkit;
  const candidate = wk?.messageHandlers?.spccBridge;
  return candidate && typeof candidate.postMessage === "function" ? candidate : null;
}

/**
 * Android save replies must always settle; a lost reply resolves false instead of hanging the UI.
 * The clock only runs while the page is visible: the system "Save to" picker hides the page, and a user may
 * take minutes there (pick a folder, rename). Once the page is visible again the reply is due quickly.
 */
export const SAVE_TIMEOUT_MS = 60_000;
export const SAVE_RETURN_TIMEOUT_MS = 15_000;

const androidPlatform = (b: WebMessageBridge): Platform => ({
  save(fileName, csv) {
    return new Promise((resolve) => {
      let settled = false;
      const doc = typeof document === "undefined" ? null : document;
      const onVisibility = () => {
        clearTimeout(timer);
        if (doc?.visibilityState === "visible") timer = setTimeout(() => settle(false), SAVE_RETURN_TIMEOUT_MS);
      };
      const settle = (ok: boolean) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        doc?.removeEventListener("visibilitychange", onVisibility);
        b.onmessage = null;
        resolve(ok);
      };
      let timer = setTimeout(() => settle(false), SAVE_TIMEOUT_MS);
      doc?.addEventListener("visibilitychange", onVisibility);
      b.onmessage = (event) => {
        try {
          const reply = JSON.parse(event.data) as { type: string; ok: boolean };
          if (reply.type === "saved") settle(reply.ok === true);
        } catch {
          settle(false);
        }
      };
      b.postMessage(JSON.stringify({ type: "save", fileName, csv }));
    });
  },
  leave() {
    b.postMessage(JSON.stringify({ type: "leave" }));
  },
  // Android builds the share text and listing link itself (constants in MainActivity); the page only asks.
  async share() {
    b.postMessage(JSON.stringify({ type: "share" }));
    return "opened";
  },
  // Play In-App Review; MainActivity falls back to market:// then the https listing.
  async rate() {
    b.postMessage(JSON.stringify({ type: "rate" }));
    return "opened";
  },
  rateLabel: "Rate Spcc",
  purge() {
    b.postMessage(JSON.stringify({ type: "purge" }));
  }
});

const IOS_MAX_SPASS_BYTES = 64 * 1024 * 1024;

const iosPlatform = (h: IosMessageBridge): Platform => ({
  store: "appstore",
  save(fileName, csv) {
    return new Promise((resolve) => {
      let settled = false;
      const doc = typeof document === "undefined" ? null : document;
      const onVisibility = () => {
        clearTimeout(timer);
        if (doc?.visibilityState === "visible") timer = setTimeout(() => settle(false), SAVE_RETURN_TIMEOUT_MS);
      };
      const settle = (ok: boolean) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        doc?.removeEventListener("visibilitychange", onVisibility);
        resolve(ok);
      };
      let timer = setTimeout(() => settle(false), SAVE_TIMEOUT_MS);
      doc?.addEventListener("visibilitychange", onVisibility);
      h.postMessage({ type: "save", fileName, csv }).then(
        (reply) => {
          const r = reply as { type?: string; ok?: boolean } | null;
          settle(r?.ok === true && (r.type === undefined || r.type === "saved"));
        },
        () => settle(false)
      );
    });
  },
  async pickFile() {
    try {
      const res = (await h.postMessage({ type: "pickFile" })) as {
        ok?: boolean;
        name?: string;
        dataBase64?: string;
        tooLarge?: boolean;
      } | null;
      if (!res || res.ok !== true) return null;
      const name = res.name || "export.spass";
      if (res.tooLarge) {
        const f = new File([], name);
        Object.defineProperty(f, "size", { value: IOS_MAX_SPASS_BYTES + 1 });
        return f;
      }
      const bytes = base64ToBytes(res.dataBase64 ?? "");
      return new File([asBuffer(bytes)], name);
    } catch {
      return null;
    }
  },
  async share() {
    try { await h.postMessage({ type: "share" }); } catch { /* ignore */ }
    return "opened";
  },
  async rate() {
    try { await h.postMessage({ type: "rate" }); } catch { /* ignore */ }
    return "opened";
  },
  rateLabel: "Rate Spcc",
  purge() {
    void h.postMessage({ type: "purge" }).catch(() => {});
  }
});

/** Android WebView without the save bridge (very old WebView): a blob download does nothing there. */
function isAndroidWebView(): boolean {
  return typeof navigator !== "undefined" && /; wv\)/.test(navigator.userAgent);
}

interface ShareNavigator {
  share?: (data: { title?: string; text?: string; url?: string }) => Promise<void>;
  clipboard?: { writeText(text: string): Promise<void> };
}

/** Web Share API, else copy the link. Never throws. */
export async function webShare(nav: ShareNavigator | undefined = typeof navigator === "undefined" ? undefined : navigator as unknown as ShareNavigator): Promise<ExternalResult> {
  if (nav && typeof nav.share === "function") {
    try {
      await nav.share({ title: SHARE_TITLE, text: SHARE_TEXT, url: LISTING_URL });
      return "shared";
    } catch (error) {
      if ((error as { name?: string } | null)?.name === "AbortError") return "cancelled";
      // NotAllowedError / unsupported data: fall through to copying the link.
    }
  }
  try {
    if (!nav?.clipboard) return "failed";
    await nav.clipboard.writeText(LISTING_URL);
    return "copied";
  } catch {
    return "failed";
  }
}

const webPlatform: Platform = {
  share: () => webShare(),
  async rate() {
    try {
      // With noopener, window.open returns null even when the tab opened.
      window.open(LISTING_URL, "_blank", "noopener,noreferrer");
      return "opened";
    } catch {
      return "failed";
    }
  },
  rateLabel: "Rate on Google Play",
  async save(fileName, csv) {
    if (isAndroidWebView()) return false;
    try {
      const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = fileName;
      link.rel = "noopener";
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1500);
      return true;
    } catch {
      return false;
    }
  }
};

export function detectPlatform(): Platform {
  const b = bridge();
  if (b) return androidPlatform(b);
  const ios = iosBridge();
  if (ios) return iosPlatform(ios);
  // Android WebView without the bridge can't open the share sheet or Play: no Share / Rate entries there.
  if (isAndroidWebView()) return { save: webPlatform.save };
  return webPlatform;
}
