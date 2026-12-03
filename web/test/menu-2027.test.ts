// @vitest-environment jsdom
// 2.0.27: Testers Community suggestions — Share, Rate, first-run walkthrough. Fake data only.
import { readFileSync } from "node:fs";
import { webcrypto } from "node:crypto";
import { EXTERNAL_GRACE_MS, WALKTHROUGH, mount } from "../src/ui/app";
import { LISTING_URL, detectPlatform, webShare, type ExternalResult, type Platform } from "../src/ui/platform";
import { WALKTHROUGH_KEY, markWalkthroughSeen, walkthroughSeen } from "../src/ui/prefs";
import { TEST_PASSWORD, sampleSpass } from "./helpers";

Object.defineProperty(globalThis, "crypto", { value: webcrypto, configurable: true });
let visibility: DocumentVisibilityState = "visible";
Object.defineProperty(document, "visibilityState", { get: () => visibility, configurable: true });
const setVisibility = (v: DocumentVisibilityState) => { visibility = v; document.dispatchEvent(new Event("visibilitychange")); };

const q = (root: Element, sel: string) => root.querySelector<HTMLElement>(sel);
const click = (root: Element, sel: string) => q(root, sel)!.click();

function boot(platform: Partial<Platform> = {}, firstRunWalkthrough = false) {
  document.body.innerHTML = '<main id="app"></main>';
  const root = document.getElementById("app")!;
  mount(root, { platform: { save: async () => true, ...platform }, firstRunWalkthrough });
  return root;
}

async function unlock(root: HTMLElement) {
  const input = root.querySelector<HTMLInputElement>("#spass-file")!;
  Object.defineProperty(input, "files", { value: [new File([await sampleSpass()], "a.spass")], configurable: true });
  input.dispatchEvent(new Event("change"));
  await vi.waitFor(() => expect(q(root, "#spass-password")).not.toBeNull());
  const pw = root.querySelector<HTMLInputElement>("#spass-password")!;
  pw.value = TEST_PASSWORD;
  pw.dispatchEvent(new Event("input"));
  click(root, "[data-testid=convert]");
  await vi.waitFor(() => expect(q(root, "[data-testid=vault]")).not.toBeNull());
}

beforeEach(() => { localStorage.clear(); visibility = "visible"; });
afterEach(() => { vi.useRealTimers(); delete (globalThis as { passBridge?: unknown }).passBridge; });

describe("first-run walkthrough", () => {
  it("shows once on first launch, then never again", () => {
    let root = boot({}, true);
    expect(q(root, "[data-testid=sheet-walkthrough]")).not.toBeNull();
    expect(localStorage.getItem(WALKTHROUGH_KEY)).toBe("1");
    click(root, "[data-testid=walkthrough-skip]");
    expect(q(root, "[data-testid=sheet-walkthrough]")).toBeNull();
    expect(q(root, "[data-testid=stage-home]")).not.toBeNull();
    root = boot({}, true);
    expect(q(root, "[data-testid=sheet-walkthrough]")).toBeNull();
  });

  it("is off unless the host opts in (embedders and tests)", () => {
    expect(q(boot(), "[data-testid=sheet-walkthrough]")).toBeNull();
  });

  it("steps through every card with Next / Back and ends on Get started", () => {
    const root = boot({}, true);
    expect(WALKTHROUGH.length).toBeGreaterThanOrEqual(2);
    expect(WALKTHROUGH.length).toBeLessThanOrEqual(4);
    for (let i = 0; i < WALKTHROUGH.length; i++) {
      expect(q(root, "[data-testid=walkthrough-step]")!.textContent).toBe(`${i + 1} of ${WALKTHROUGH.length}`);
      expect(q(root, "[data-testid=walkthrough-card] h2")!.textContent).toBe(WALKTHROUGH[i].title);
      expect(q(root, "[data-testid=walkthrough-back]") === null).toBe(i === 0);
      if (i < WALKTHROUGH.length - 1) click(root, "[data-testid=walkthrough-next]");
    }
    expect(q(root, "[data-testid=walkthrough-skip]")).toBeNull();
    click(root, "[data-testid=walkthrough-back]");
    expect(q(root, "[data-testid=walkthrough-step]")!.textContent).toBe(`${WALKTHROUGH.length - 1} of ${WALKTHROUGH.length}`);
    click(root, "[data-testid=walkthrough-next]");
    click(root, "[data-testid=walkthrough-done]");
    expect(q(root, "[data-testid=sheet-walkthrough]")).toBeNull();
  });

  it("Android Back steps back a card, then closes", () => {
    const root = boot({}, true);
    const back = (globalThis as unknown as { spccBack: () => boolean }).spccBack;
    click(root, "[data-testid=walkthrough-next]");
    expect(back()).toBe(true);
    expect(q(root, "[data-testid=walkthrough-step]")!.textContent).toBe(`1 of ${WALKTHROUGH.length}`);
    expect(back()).toBe(true);
    expect(q(root, "[data-testid=sheet-walkthrough]")).toBeNull();
    expect(back()).toBe(false);
  });

  it("explains the Samsung Pass export path and the convert flow, hedged", () => {
    const text = WALKTHROUGH.map((c) => [c.title, c.body, ...(c.path ?? []), c.note ?? ""].join(" ")).join(" ");
    for (const s of ["Samsung Pass", "Export data to phone", "export password", ".spass", "Choose .spass file", "Save CSV", "can differ"]) expect(text).toContain(s);
    expect(text).not.toMatch(/Samsung account password/);
  });

  it("re-opens from the menu (How it works)", () => {
    const root = boot();
    click(root, "[data-testid=menu]");
    click(root, "[data-testid=menu-help]");
    expect(q(root, "[data-testid=walkthrough-step]")!.textContent).toBe(`1 of ${WALKTHROUGH.length}`);
  });

  it("blocked storage counts as seen (no walkthrough on every launch)", () => {
    const spy = vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => { throw new Error("blocked"); });
    expect(walkthroughSeen()).toBe(true);
    spy.mockRestore();
    expect(walkthroughSeen()).toBe(false);
    markWalkthroughSeen();
    expect(walkthroughSeen()).toBe(true);
  });
});

describe("menu: Share and Rate", () => {
  it("menu lists How it works, Share, Rate, About — and nothing on home's staged flow changes", () => {
    const root = boot({ share: async () => "opened", rate: async () => "opened", rateLabel: "Rate Spcc" });
    expect(q(root, "[data-testid=menu-share]")).toBeNull();
    click(root, "[data-testid=menu]");
    const labels = [...root.querySelectorAll(".menu-row b")].map((b) => b.textContent);
    expect(labels).toEqual(["How it works", "Share Spcc", "Rate Spcc", "About & privacy"]);
  });

  it("hides Share and Rate when the platform can't do them", () => {
    const root = boot();
    click(root, "[data-testid=menu]");
    expect(q(root, "[data-testid=menu-share]")).toBeNull();
    expect(q(root, "[data-testid=menu-rate]")).toBeNull();
    expect(q(root, "[data-testid=menu-help]")).not.toBeNull();
  });

  it("Share from the vault keeps the vault while the share sheet hides the page", async () => {
    const share = vi.fn(async (): Promise<ExternalResult> => "opened");
    const root = boot({ share });
    await unlock(root);
    click(root, "[data-testid=menu]");
    click(root, "[data-testid=menu-share]");
    expect(share).toHaveBeenCalledOnce();
    expect(q(root, "[data-testid=sheet-menu]")).toBeNull();
    setVisibility("hidden");
    setVisibility("visible");
    expect(q(root, "[data-testid=vault]")).not.toBeNull();
    // Once back, leaving the app wipes again.
    await new Promise((r) => setTimeout(r, 700));
    setVisibility("hidden");
    expect(q(root, "[data-testid=vault]")).toBeNull();
  });

  it("if nothing opened, the hold ends after the grace period", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const rate = vi.fn(async (): Promise<ExternalResult> => "opened");
    const root = boot({ rate });
    await unlock(root);
    click(root, "[data-testid=menu]");
    click(root, "[data-testid=menu-rate]");
    expect(rate).toHaveBeenCalledOnce();
    vi.advanceTimersByTime(EXTERNAL_GRACE_MS + 10);
    setVisibility("hidden");
    expect(q(root, "[data-testid=vault]")).toBeNull();
  });

  it("web copy fallback shows Link copied; failure shows the link", async () => {
    let root = boot({ share: async () => "copied" });
    click(root, "[data-testid=menu]");
    click(root, "[data-testid=menu-share]");
    await vi.waitFor(() => expect(q(root, "[data-testid=snackbar]")!.textContent).toBe("Link copied"));
    root = boot({ share: async () => "failed" });
    click(root, "[data-testid=menu]");
    click(root, "[data-testid=menu-share]");
    await vi.waitFor(() => expect(q(root, "[data-testid=snackbar]")!.textContent).toContain(LISTING_URL));
  });
});

describe("platform share / rate", () => {
  it("webShare: Web Share API, cancel, copy fallback, failure", async () => {
    const share = vi.fn(async () => {});
    expect(await webShare({ share })).toBe("shared");
    expect(share).toHaveBeenCalledWith(expect.objectContaining({ url: LISTING_URL }));
    const abort = Object.assign(new Error("x"), { name: "AbortError" });
    expect(await webShare({ share: async () => { throw abort; } })).toBe("cancelled");
    const writeText = vi.fn(async () => {});
    expect(await webShare({ share: async () => { throw new Error("NotAllowed"); }, clipboard: { writeText } })).toBe("copied");
    expect(writeText).toHaveBeenCalledWith(LISTING_URL);
    expect(await webShare({ clipboard: { writeText: async () => { throw new Error("denied"); } } })).toBe("failed");
    expect(await webShare({})).toBe("failed");
  });

  it("Android asks MainActivity to share / rate; the page never sends the text or a URL", async () => {
    const sent: string[] = [];
    (globalThis as { passBridge?: unknown }).passBridge = { postMessage: (m: string) => sent.push(m), onmessage: null };
    const p = detectPlatform();
    expect(await p.share!()).toBe("opened");
    expect(await p.rate!()).toBe("opened");
    expect(sent.map((m) => JSON.parse(m))).toEqual([{ type: "share" }, { type: "rate" }]);
    expect(p.rateLabel).toBe("Rate Spcc");
  });

  it("web rate opens the Play listing in a new tab", async () => {
    const open = vi.spyOn(window, "open").mockImplementation(() => null);
    const p = detectPlatform();
    expect(await p.rate!()).toBe("opened");
    expect(open).toHaveBeenCalledWith(LISTING_URL, "_blank", "noopener,noreferrer");
    expect(p.rateLabel).toBe("Rate on Google Play");
    open.mockRestore();
  });

  it("listing link is the Play listing for com.jrrahman.passtocsv", () => {
    expect(LISTING_URL).toBe("https://play.google.com/store/apps/details?id=com.jrrahman.passtocsv");
  });
});

describe("Android: share sheet + Play In-App Review with listing fallback", () => {
  const activity = readFileSync("android/app/src/main/java/com/jrrahman/passtocsv/MainActivity.kt", "utf8");
  const gradle = readFileSync("android/app/build.gradle.kts", "utf8");
  it("shares the listing with ACTION_SEND text built in Kotlin", () => {
    expect(activity).toMatch(/Intent\.ACTION_SEND/);
    expect(activity).toContain(`"${LISTING_URL}"`);
    expect(activity).toMatch(/Intent\.createChooser/);
  });
  it("rates with ReviewManager, falling back to market:// then https", () => {
    expect(gradle).toMatch(/com\.google\.android\.play:review:/);
    expect(activity).toMatch(/ReviewManagerFactory\.create/);
    expect(activity).toMatch(/launchReviewFlow/);
    expect(activity).toContain('"market://details?id=com.jrrahman.passtocsv"');
  });
  it("versionCode 48 / 2.0.30", () => {
    expect(gradle).toMatch(/versionCode = 48\b/);
    expect(gradle).toMatch(/versionName = "2\.0\.30"/);
  });
});
