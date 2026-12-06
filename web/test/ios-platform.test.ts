// @vitest-environment jsdom
import { webcrypto } from "node:crypto";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MAX_SPASS_BYTES, TOO_LARGE } from "../src/lib";
import { bytesToBase64 } from "../src/lib/bytes";
import { mount } from "../src/ui/app";
import { legalForStore } from "../src/ui/legal";
import { SAVE_TIMEOUT_MS, detectPlatform } from "../src/ui/platform";
import { TEST_PASSWORD, sampleSpass } from "./helpers";

Object.defineProperty(globalThis, "crypto", { value: webcrypto, configurable: true });

const q = (root: Element, sel: string) => root.querySelector<HTMLElement>(sel);
const click = (root: Element, sel: string) => q(root, sel)!.click();

const MAILTO = "mail" + "to:";
const PERSONAL_A = ["jrrah" + "man01", "gmail.com"].join("@");
const PERSONAL_B = ["juelhos" + "sainnn", "gmail.com"].join("@");
const GITHUB = "git" + "hub.com";
const hasBanned = (text: string) =>
  text.includes(MAILTO) || text.includes(PERSONAL_A) || text.includes(PERSONAL_B) || text.toLowerCase().includes(GITHUB);

function installIosBridge(handler: (msg: unknown) => Promise<unknown>) {
  (globalThis as { webkit?: unknown }).webkit = {
    messageHandlers: {
      spccBridge: { postMessage: handler }
    }
  };
}

function bootIos(opts: { requireTerms?: boolean; firstRunWalkthrough?: boolean } = {}) {
  document.body.innerHTML = '<main id="app"></main>';
  const root = document.getElementById("app")!;
  mount(root, {
    requireTerms: opts.requireTerms,
    firstRunWalkthrough: opts.firstRunWalkthrough
  });
  return root;
}

beforeEach(() => {
  localStorage.clear();
});

afterEach(() => {
  delete (globalThis as { passBridge?: unknown }).passBridge;
  delete (globalThis as { webkit?: unknown }).webkit;
  delete (globalThis as { spccBackground?: unknown }).spccBackground;
  delete (globalThis as { spccOpenFile?: unknown }).spccOpenFile;
  vi.useRealTimers();
});

describe("iOS WKScriptMessageHandlerWithReply platform", () => {
  it("detects spccBridge with store='appstore', Rate Spcc, and no leave", () => {
    installIosBridge(async () => ({ ok: true }));
    const p = detectPlatform();
    expect(p.store).toBe("appstore");
    expect(p.rateLabel).toBe("Rate Spcc");
    expect(p.leave).toBeUndefined();
    expect(typeof p.pickFile).toBe("function");
  });

  it("save resolves true/false from reply and false on timeout", async () => {
    installIosBridge(async () => ({ type: "saved", ok: true }));
    await expect(detectPlatform().save("spcc-apple.csv", "a,b")).resolves.toBe(true);

    installIosBridge(async () => ({ type: "saved", ok: false }));
    await expect(detectPlatform().save("spcc-apple.csv", "a,b")).resolves.toBe(false);

    vi.useFakeTimers();
    installIosBridge(() => new Promise(() => {}));
    const pending = detectPlatform().save("spcc-apple.csv", "a,b");
    vi.advanceTimersByTime(SAVE_TIMEOUT_MS);
    await expect(pending).resolves.toBe(false);
  });

  it("pickFile decodes base64, handles tooLarge without 65MB allocation, and returns null on cancel", async () => {
    const spass = await sampleSpass();
    const b64 = bytesToBase64(new TextEncoder().encode(spass));
    installIosBridge(async () => ({ ok: true, name: "my.spass", dataBase64: b64, tooLarge: false }));
    const file = await detectPlatform().pickFile!();
    expect(file).not.toBeNull();
    expect(file!.name).toBe("my.spass");
    const readText = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result ?? ""));
      reader.onerror = () => reject(reader.error);
      reader.readAsText(file!);
    });
    expect(readText).toBe(spass);

    installIosBridge(async () => ({ ok: true, name: "huge.spass", tooLarge: true }));
    const huge = await detectPlatform().pickFile!();
    expect(huge).not.toBeNull();
    expect(huge!.size).toBeGreaterThan(MAX_SPASS_BYTES);

    installIosBridge(async () => ({ ok: false }));
    await expect(detectPlatform().pickFile!()).resolves.toBeNull();
  });

  it("share, rate, and purge send exact messages", async () => {
    const sent: unknown[] = [];
    installIosBridge(async (msg) => {
      sent.push(msg);
      return { ok: true };
    });
    const p = detectPlatform();
    expect(await p.share!()).toBe("opened");
    expect(await p.rate!()).toBe("opened");
    p.purge!();
    expect(sent).toEqual([{ type: "share" }, { type: "rate" }, { type: "purge" }]);
  });
});

describe("iOS legal copy and UI flows", () => {
  it("appstore legal copy contains no Google Play, Android, or banned strings", () => {
    const copy = legalForStore("appstore");
    const texts = [
      copy.termsMd,
      copy.privacyMd,
      copy.licensesMd,
      copy.shareSub,
      copy.aboutIntro,
      copy.aboutRefunds,
      ...copy.termsSummary
    ];
    for (const t of texts) {
      expect(t).not.toMatch(/Google Play/i);
      expect(t).not.toMatch(/\bAndroid app\b/i);
      expect(t).not.toMatch(/play\.google\.com/i);
      expect(hasBanned(t)).toBe(false);
    }
    expect(copy.termsMd).toContain("AS IS / NO WARRANTY");
    expect(copy.termsMd).toContain("OUR LIABILITY IS LIMITED TO THE PRICE YOU PAID");
    expect(copy.privacyMd).toContain("StoreKit");
  });

  it("mounts iOS Terms, legal sheets, Menu, and About without Google Play references", () => {
    installIosBridge(async () => ({ ok: true }));
    const root = bootIos({ requireTerms: true });
    expect(q(root, "[data-testid=stage-terms]")!.textContent).toContain("App Store");
    expect(q(root, "[data-testid=stage-terms]")!.textContent).not.toContain("Google Play");

    click(root, "[data-testid=open-terms]");
    expect(q(root, "[data-testid=sheet-terms]")!.textContent).toContain("App Store");
    expect(q(root, "[data-testid=sheet-terms]")!.textContent).not.toContain("Google Play");
    click(root, ".sheet .x");

    click(root, "[data-testid=open-privacy]");
    expect(q(root, "[data-testid=sheet-privacy]")!.textContent).toContain("StoreKit");
    expect(q(root, "[data-testid=sheet-privacy]")!.textContent).not.toContain("Google Play");
    click(root, ".sheet .x");

    click(root, "[data-testid=agree-terms]");
    click(root, "[data-testid=menu]");
    expect(q(root, "[data-testid=menu-share]")!.textContent).toContain("Send the App Store link");
    click(root, "[data-testid=menu-about]");
    const about = q(root, "[data-testid=sheet-about]")!.textContent!;
    expect(about).toContain("App Store");
    expect(about).not.toContain("Google Play");
    click(root, "[data-testid=about-licenses]");
    const licenses = q(root, "[data-testid=sheet-licenses]")!.textContent!;
    expect(licenses).toContain("StoreKit");
    expect(licenses).not.toContain("AndroidX");
  });

  it("spccOpenFile queues behind Terms and unlocks after Agree, and handles tooLarge", async () => {
    installIosBridge(async () => ({ ok: true }));
    const root = bootIos({ requireTerms: true });
    const spass = await sampleSpass();
    const b64 = bytesToBase64(new TextEncoder().encode(spass));

    const openFn = (globalThis as unknown as { spccOpenFile: (n: string, b: string, big?: boolean) => void }).spccOpenFile;
    openFn("imported.spass", b64, false);
    expect(q(root, "[data-testid=stage-terms]")).not.toBeNull();

    click(root, "[data-testid=agree-terms]");
    await vi.waitFor(() => expect(q(root, "#spass-password")).not.toBeNull());
    expect(q(root, "[data-testid=filename]")!.textContent).toBe("imported.spass");

    const pw = root.querySelector<HTMLInputElement>("#spass-password")!;
    pw.value = TEST_PASSWORD;
    pw.dispatchEvent(new Event("input"));
    click(root, "[data-testid=convert]");
    await vi.waitFor(() => expect(q(root, "[data-testid=vault]")).not.toBeNull());

    const bgFn = (globalThis as unknown as { spccBackground: () => void }).spccBackground;
    bgFn();
    expect(q(root, "[data-testid=vault]")).toBeNull();
    expect(q(root, "[data-testid=stage-home]")).not.toBeNull();

    openFn("oversize.spass", "", true);
    await vi.waitFor(() => expect(q(root, "[data-testid=file-error]")!.textContent).toBe(TOO_LARGE));
  });
});
