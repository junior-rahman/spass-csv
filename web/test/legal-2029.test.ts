// @vitest-environment jsdom
// 2.0.29: Terms of Use, privacy, licenses, filenames, session purge. Fake data only.
import { readFileSync } from "node:fs";
import { webcrypto } from "node:crypto";
import { ITERATIONS, SALT_BYTES, IV_BYTES } from "../src/lib/crypto";
import { FORMATS, fileNameFor } from "../src/lib";
import { mount, WALKTHROUGH } from "../src/ui/app";
import {
  ALLOWED_URLS,
  COMPAT_TRADEMARK,
  LICENSES_MD,
  LICENSES_URL,
  PRIVACY_MD,
  PRIVACY_URL,
  SAMSUNG_TRADEMARK,
  TERMS_MD,
  TERMS_UPDATED,
  TERMS_URL,
  TERMS_VERSION,
  parseMarkdown
} from "../src/ui/legal";
import { SHARE_TITLE, SHARE_TEXT, detectPlatform, type Platform } from "../src/ui/platform";
import { FORMAT_KEY, SETTINGS_KEYS, TERMS_KEY, WALKTHROUGH_KEY, acceptTerms, termsAccepted } from "../src/ui/prefs";
import { TEST_PASSWORD, sampleSpass } from "./helpers";

Object.defineProperty(globalThis, "crypto", { value: webcrypto, configurable: true });

const q = (root: Element, sel: string) => root.querySelector<HTMLElement>(sel);
const click = (root: Element, sel: string) => q(root, sel)!.click();

function boot(opts: { requireTerms?: boolean; firstRunWalkthrough?: boolean; platform?: Partial<Platform> } = {}) {
  document.body.innerHTML = '<main id="app"></main>';
  const root = document.getElementById("app")!;
  const handle = mount(root, {
    platform: { save: async () => true, ...opts.platform },
    requireTerms: opts.requireTerms,
    firstRunWalkthrough: opts.firstRunWalkthrough
  });
  return { root, handle };
}

beforeEach(() => localStorage.clear());
afterEach(() => { delete (globalThis as { passBridge?: unknown }).passBridge; });

describe("canonical legal files", () => {
  it("in-app text matches TERMS.md, PRIVACY.md and LICENSES.md", () => {
    expect(TERMS_MD).toBe(readFileSync("TERMS.md", "utf8"));
    expect(PRIVACY_MD).toBe(readFileSync("PRIVACY.md", "utf8"));
    expect(LICENSES_MD).toBe(readFileSync("LICENSES.md", "utf8"));
  });
  it("terms, privacy and README carry the exact trademark lines", () => {
    for (const file of ["TERMS.md", "PRIVACY.md", "README.md"]) {
      const text = readFileSync(file, "utf8");
      expect(text, file).toContain(SAMSUNG_TRADEMARK);
      expect(text, file).toContain(COMPAT_TRADEMARK);
    }
  });
  it("terms include own-file, plaintext CSV, as-is, cap, refunds, New York law, and no lawyer claim", () => {
    expect(TERMS_MD).toMatch(/Last updated: 2 December 2026/);
    expect(TERMS_MD).toMatch(/your own file only|only on a Samsung Pass \.spass export that you made/i);
    expect(TERMS_MD).toMatch(/plain text/i);
    expect(TERMS_MD).toMatch(/as is/i);
    expect(TERMS_MD).toMatch(/price you paid/i);
    expect(TERMS_MD).toMatch(/indirect/i);
    expect(TERMS_MD).toMatch(/EU/);
    expect(TERMS_MD).toMatch(/Google Play/);
    expect(TERMS_MD).toContain("jrrahman01@gmail.com");
    expect(TERMS_MD).toMatch(/New York/);
    expect(TERMS_MD).toMatch(/have not been reviewed by a lawyer/);
  });
  it("privacy policy: developer, 3 settings, no collection, Play-only network, no selling", () => {
    expect(PRIVACY_MD.startsWith("# Privacy Policy\n")).toBe(true);
    expect(PRIVACY_MD).toContain("Jrrahman01 / Juel Hossain");
    expect(PRIVACY_MD).toContain("jrrahman01@gmail.com");
    expect(PRIVACY_MD).toMatch(/stores 3 settings/);
    expect(PRIVACY_MD).toMatch(/does not collect, upload, or transmit/i);
    expect(PRIVACY_MD).toMatch(/INTERNET permission is used only by Google Play/);
    expect(PRIVACY_MD).toMatch(/do not sell or share/i);
    expect(PRIVACY_MD).toContain(PRIVACY_URL);
    expect(SETTINGS_KEYS).toHaveLength(3);
    expect(SETTINGS_KEYS).toEqual([FORMAT_KEY, WALKTHROUGH_KEY, TERMS_KEY]);
  });
  it("Pages-ready privacy policy has the title and front matter", () => {
    const page = readFileSync("docs/privacy-policy.md", "utf8");
    expect(page.startsWith("---\ntitle: Privacy Policy\n---\n")).toBe(true);
    expect(page).toContain("# Privacy Policy");
    expect(page).toContain("stores 3 settings");
  });
  it("licenses list MIT, the Gradle AndroidX and Play libraries, Outfit, and no third-party JS in the bundle", () => {
    expect(LICENSES_MD).toMatch(/MIT License/);
    expect(LICENSES_MD).toMatch(/AndroidX Activity/);
    expect(LICENSES_MD).toMatch(/AndroidX WebKit/);
    expect(LICENSES_MD).toMatch(/AndroidX Fragment/);
    expect(LICENSES_MD).toMatch(/Google Play In-App Updates/);
    expect(LICENSES_MD).toMatch(/Google Play In-App Review/);
    expect(LICENSES_MD).toMatch(/SIL Open Font License/);
    expect(LICENSES_MD).toMatch(/No third-party JavaScript libraries are included in the bundle/);
  });
});

describe("first-run terms gate", () => {
  it("is off unless the host opts in", () => {
    const { root } = boot({ firstRunWalkthrough: true });
    expect(q(root, "[data-testid=stage-terms]")).toBeNull();
    expect(q(root, "[data-testid=sheet-walkthrough]")).not.toBeNull();
  });
  it("shows Terms before the walkthrough, and Agree continues to the walkthrough", () => {
    const { root } = boot({ requireTerms: true, firstRunWalkthrough: true });
    expect(q(root, "[data-testid=stage-terms]")).not.toBeNull();
    expect(q(root, "[data-testid=sheet-walkthrough]")).toBeNull();
    expect(q(root, "[data-testid=terms-updated]")!.textContent).toBe(`Last updated: ${TERMS_UPDATED}`);
    expect(q(root, "[data-testid=agree-terms]")!.textContent).toBe("Agree and continue");
    expect(q(root, "[data-testid=stage-terms] .cta")).not.toBeNull();
    expect(root.querySelectorAll("[data-testid=stage-terms] .cta")).toHaveLength(1);
    click(root, "[data-testid=agree-terms]");
    expect(localStorage.getItem(TERMS_KEY)).toBe(TERMS_VERSION);
    expect(q(root, "[data-testid=stage-terms]")).toBeNull();
    expect(q(root, "[data-testid=walkthrough-step]")!.textContent).toBe(`1 of ${WALKTHROUGH.length}`);
  });
  it("Full Terms and Privacy open as sheets without accepting, and Back returns to the agree screen", () => {
    const { root } = boot({ requireTerms: true });
    click(root, "[data-testid=open-terms]");
    expect(q(root, "[data-testid=sheet-terms]")!.textContent).toContain("Your own file only");
    expect(q(root, "[data-testid=legal-url]")!.textContent).toBe(TERMS_URL);
    const back = (globalThis as unknown as { spccBack: () => boolean }).spccBack;
    expect(back()).toBe(true);
    expect(q(root, "[data-testid=stage-terms]")).not.toBeNull();
    expect(q(root, "[data-testid=sheet-terms]")).toBeNull();
    click(root, "[data-testid=open-privacy]");
    expect(q(root, "[data-testid=sheet-privacy]")!.textContent).toContain("Privacy Policy");
    expect(q(root, "[data-testid=legal-url]")!.textContent).toBe(PRIVACY_URL);
    expect(termsAccepted()).toBe(false);
  });
  it("Back on the agree screen is left to the system (does not skip Terms)", () => {
    boot({ requireTerms: true });
    const back = (globalThis as unknown as { spccBack: () => boolean }).spccBack;
    expect(back()).toBe(false);
    expect(termsAccepted()).toBe(false);
  });
  it("a new terms version re-prompts even if a previous version was accepted", () => {
    localStorage.setItem(TERMS_KEY, "0");
    const { root } = boot({ requireTerms: true });
    expect(q(root, "[data-testid=stage-terms]")).not.toBeNull();
  });
  it("blocked storage does not count as acceptance (re-prompt)", () => {
    const spy = vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => { throw new Error("blocked"); });
    expect(termsAccepted()).toBe(false);
    spy.mockRestore();
    acceptTerms();
    expect(termsAccepted()).toBe(true);
  });
});

describe("About legal links and licenses", () => {
  it("About links Terms, Privacy and Open source licenses, and the licenses sheet names the bundled deps", () => {
    const { root } = boot();
    click(root, "[data-testid=menu]");
    click(root, "[data-testid=menu-about]");
    click(root, "[data-testid=about-licenses]");
    const text = q(root, "[data-testid=sheet-licenses]")!.textContent!;
    expect(text).toContain("MIT");
    expect(text).toContain("AndroidX Activity");
    expect(text).toContain("Google Play In-App Review");
    expect(text).toContain("Outfit");
    expect(q(root, "[data-testid=legal-url]")!.textContent).toBe(LICENSES_URL);
  });
});

describe("share title, filenames, crypto constants", () => {
  it("SHARE_TITLE drops Spass; share text still describes a Samsung Pass .spass export", () => {
    expect(SHARE_TITLE).toBe("Spcc: export to CSV");
    expect(SHARE_TITLE).not.toMatch(/Spass/);
    expect(SHARE_TEXT).toMatch(/Samsung Pass \.spass export/);
    const activity = readFileSync("android/app/src/main/java/com/jrrahman/passtocsv/MainActivity.kt", "utf8");
    expect(activity).toContain(`SHARE_TITLE = "${SHARE_TITLE}"`);
  });
  it("default filenames are spcc-<target>.csv", () => {
    expect(FORMATS.map((f) => f.fileName)).toEqual([
      "spcc-1password.csv", "spcc-google.csv", "spcc-apple.csv", "spcc-bitwarden.csv", "spcc-other.csv"
    ]);
    expect(fileNameFor("google")).toBe("spcc-google.csv");
  });
  it("Android SAFE_NAME allows every page filename and rejects the old samsung-pass prefix", () => {
    const activity = readFileSync("android/app/src/main/java/com/jrrahman/passtocsv/MainActivity.kt", "utf8");
    const raw = activity.match(/SAFE_NAME = Regex\("(.+)"\)/)![1].replace(/\\\\/g, "\\");
    const safe = new RegExp(raw);
    for (const name of [...FORMATS.map((f) => f.fileName), "spcc-cards.csv", "spcc-notes.csv", "spcc-addresses.csv"]) {
      expect(safe.test(name), name).toBe(true);
    }
    expect(safe.test("samsung-pass-google.csv")).toBe(false);
    expect(safe.test("passwords.csv")).toBe(false);
  });
  it("decrypts with PBKDF2-SHA-256 at 70,000 iterations and AES-CBC-256", () => {
    expect(ITERATIONS).toBe(70_000);
    expect(SALT_BYTES).toBe(20);
    expect(IV_BYTES).toBe(16);
    const src = readFileSync("web/src/lib/crypto.ts", "utf8");
    expect(src).toMatch(/hash: "SHA-256"/);
    expect(src).toMatch(/name: "AES-CBC", length: 256/);
    const exportDoc = readFileSync("docs/EXPORT.md", "utf8");
    expect(exportDoc).toMatch(/70,000/);
    expect(exportDoc).toMatch(/PBKDF2/);
    expect(exportDoc).toMatch(/AES-CBC/);
    expect(exportDoc).toMatch(/makes no ECCN or exemption claim/);
    expect(exportDoc).not.toMatch(/EAR99|classified as|is exempt/i);
  });
  it("parseMarkdown keeps numbered privacy settings as a list", () => {
    const nodes = parseMarkdown(PRIVACY_MD);
    const list = nodes.find((n) => n.kind === "ol");
    expect(list?.kind === "ol" && list.items).toHaveLength(3);
  });
});

describe("Leave / Change file purge", () => {
  it("keeps the 3 settings, asks Android to purge, and does not leave vault keys behind", async () => {
    localStorage.setItem(FORMAT_KEY, "google");
    localStorage.setItem(WALKTHROUGH_KEY, "1");
    localStorage.setItem(TERMS_KEY, TERMS_VERSION);
    localStorage.setItem("passtocsv.stale", "nope");
    sessionStorage.setItem("tmp", "1");
    const purge = vi.fn();
    const { root } = boot({ platform: { purge } });
    const input = root.querySelector<HTMLInputElement>("#spass-file")!;
    Object.defineProperty(input, "files", { value: [new File([await sampleSpass()], "a.spass")], configurable: true });
    input.dispatchEvent(new Event("change"));
    await vi.waitFor(() => expect(q(root, "#spass-password")).not.toBeNull());
    click(root, "[data-testid=change-file]");
    expect(purge).toHaveBeenCalledOnce();
    expect(localStorage.getItem(FORMAT_KEY)).toBe("google");
    expect(localStorage.getItem(WALKTHROUGH_KEY)).toBe("1");
    expect(localStorage.getItem(TERMS_KEY)).toBe(TERMS_VERSION);
    expect(localStorage.getItem("passtocsv.stale")).toBeNull();
    expect(sessionStorage.getItem("tmp")).toBeNull();
  });
  it("Android MainActivity handles purge and only opens allowlisted URLs", () => {
    const activity = readFileSync("android/app/src/main/java/com/jrrahman/passtocsv/MainActivity.kt", "utf8");
    expect(activity).toMatch(/fun purgeSession/);
    expect(activity).toMatch(/clearCache\(true\)/);
    expect(activity).toMatch(/pendingCsv = null/);
    for (const url of ALLOWED_URLS) expect(activity).toContain(`"${url}"`);
    expect(ALLOWED_URLS).toEqual([TERMS_URL, PRIVACY_URL, LICENSES_URL, "mailto:jrrahman01@gmail.com"]);
  });
});
