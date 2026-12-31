// @vitest-environment jsdom
// 2.0.29: Terms of Use, privacy, licenses, filenames, session purge. Fake data only.
import { readFileSync } from "node:fs";
import { webcrypto } from "node:crypto";
import { ITERATIONS, SALT_BYTES, IV_BYTES } from "../src/lib/crypto";
import { FORMATS, fileNameFor } from "../src/lib";
import { mount, WALKTHROUGH } from "../src/ui/app";
import {
  COMPAT_TRADEMARK,
  DEVELOPER,
  LICENSES_MD,
  PRIVACY_MD,
  SAMSUNG_TRADEMARK,
  TERMS_MD,
  TERMS_SUMMARY,
  TERMS_UPDATED,
  TERMS_VERSION,
  parseMarkdown
} from "../src/ui/legal";
import { SHARE_TITLE, SHARE_TEXT, detectPlatform, type Platform } from "../src/ui/platform";
import { FORMAT_KEY, SETTINGS_KEYS, TERMS_KEY, WALKTHROUGH_KEY, acceptTerms, termsAccepted } from "../src/ui/prefs";
import { TEST_PASSWORD, sampleSpass } from "./helpers";

Object.defineProperty(globalThis, "crypto", { value: webcrypto, configurable: true });

const q = (root: Element, sel: string) => root.querySelector<HTMLElement>(sel);
const click = (root: Element, sel: string) => q(root, sel)!.click();
/** Split so a repo search for these strings stays clean. */
const MAILTO = "mail" + "to:";
const PERSONAL_A = ["jrrah" + "man01", "gmail.com"].join("@");
const PERSONAL_B = ["juelhos" + "sainnn", "gmail.com"].join("@");
const GITHUB = "git" + "hub.com";
const hasBanned = (text: string) =>
  text.includes(MAILTO) || text.includes(PERSONAL_A) || text.includes(PERSONAL_B) || text.toLowerCase().includes(GITHUB);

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
    expect(TERMS_MD).toMatch(/Last updated: 8 December 2026/);
    expect(TERMS_MD).toMatch(/your own file only|only on a Samsung Pass \.spass export that you made/i);
    expect(TERMS_MD).toMatch(/plain text/i);
    expect(TERMS_MD).toMatch(/as is/i);
    expect(TERMS_MD).toMatch(/price you paid/i);
    expect(TERMS_MD).toMatch(/indirect/i);
    expect(TERMS_MD).toMatch(/EU/);
    expect(TERMS_MD).toMatch(/Google Play/);
    expect(TERMS_MD).toMatch(/developer contact options on the app’s Google Play listing/);
    expect(hasBanned(TERMS_MD)).toBe(false);
    expect(TERMS_MD).toMatch(/New York/);
    expect(TERMS_MD).toMatch(/have not been reviewed by a lawyer/);
    expect(TERMS_MD).toMatch(/Conversion and import/);
    expect(TERMS_MD).toMatch(/Keep your \.spass file until you have confirmed the import/);
    expect(TERMS_MD).toMatch(/AS IS \/ NO WARRANTY/);
    expect(TERMS_MD).toMatch(/NO WARRANTIES OF ANY KIND, EXPRESS OR IMPLIED/);
    expect(TERMS_MD).toMatch(/SILPIN LLC’S LIABILITY IS LIMITED TO THE PRICE YOU PAID/);
    expect(TERMS_MD).toMatch(/EVEN IF WE WERE TOLD THEY MIGHT HAPPEN/);
    expect(TERMS_MD).toMatch(/satisfactory quality and as described/);
    expect(TERMS_MD).toMatch(/If we change these terms, the app will ask you to agree/);
    expect(TERMS_MD).toMatch(/old enough to enter a binding contract/);
    expect(TERMS_MD).toMatch(/You accept these terms by tapping Agree and continue/);
    expect(TERMS_MD).toMatch(/If a court finds any part of these terms unenforceable/);
  });
  it("privacy policy: developer, 3 settings, no collection, Play-only network, no selling", () => {
    expect(PRIVACY_MD.startsWith("# Privacy Policy\n")).toBe(true);
    expect(PRIVACY_MD).toContain("Provider: SILPIN LLC");
    expect(DEVELOPER).toBe("SILPIN LLC");
    expect(hasBanned(PRIVACY_MD)).toBe(false);
    expect(PRIVACY_MD).not.toContain("Juel " + "Hossain");
    expect(PRIVACY_MD).toMatch(/Three settings are stored only locally/);
    expect(PRIVACY_MD).toMatch(/does not collect or share personal data/i);
    expect(PRIVACY_MD).toMatch(/INTERNET permission is used only by Google Play/);
    expect(PRIVACY_MD).toMatch(/do not sell or share/i);
    expect(PRIVACY_MD).toMatch(/developer contact options on the app’s Google Play listing/);
    expect(PRIVACY_MD).not.toMatch(/github\.com/);
    expect(SETTINGS_KEYS).toHaveLength(3);
    expect(SETTINGS_KEYS).toEqual([FORMAT_KEY, WALKTHROUGH_KEY, TERMS_KEY]);
  });
  it("Pages-ready privacy policy has the title and front matter", () => {
    const page = readFileSync("docs/privacy-policy.md", "utf8");
    expect(page.startsWith("---\ntitle: Privacy Policy\n---\n")).toBe(true);
    expect(page).toContain("# Privacy Policy");
    expect(page).toContain("Three settings are stored only locally");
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
    expect(q(root, "[data-testid=legal-url]")).toBeNull();
    expect(q(root, "[data-testid=legal-body]")!.textContent).toContain("Your own file only");
    const back = (globalThis as unknown as { spccBack: () => boolean }).spccBack;
    expect(back()).toBe(true);
    expect(q(root, "[data-testid=stage-terms]")).not.toBeNull();
    expect(q(root, "[data-testid=sheet-terms]")).toBeNull();
    click(root, "[data-testid=open-privacy]");
    expect(q(root, "[data-testid=sheet-privacy]")!.textContent).toContain("Privacy Policy");
    expect(q(root, "[data-testid=legal-url]")).toBeNull();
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
    expect(q(root, "[data-testid=legal-url]")).toBeNull();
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
  it("parseMarkdown keeps the privacy policy body readable", () => {
    const nodes = parseMarkdown(PRIVACY_MD);
    expect(nodes.some((n) => n.kind === "p" && /Three settings/.test(n.text))).toBe(true);
    expect(nodes.some((n) => n.kind === "h1" && n.text === "Privacy Policy")).toBe(true);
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
  it("Android MainActivity handles purge", () => {
    const activity = readFileSync("android/app/src/main/java/com/jrrahman/passtocsv/MainActivity.kt", "utf8");
    expect(activity).toMatch(/fun purgeSession/);
    expect(activity).toMatch(/clearCache\(true\)/);
    expect(activity).toMatch(/pendingCsv = null/);
  });
});

describe("2.0.30: no in-app links leave the app except Share and Rate", () => {
  it("a previous terms version re-prompts", () => {
    localStorage.setItem(TERMS_KEY, "1");
    const { root } = boot({ requireTerms: true });
    expect(q(root, "[data-testid=stage-terms]")).not.toBeNull();
  });
  it("bundled legal text and UI source contain no mailto, no personal email, and no GitHub URL", () => {
    for (const text of [TERMS_MD, PRIVACY_MD, LICENSES_MD]) {
      expect(hasBanned(text)).toBe(false);
    }
    const sources = [
      readFileSync("web/src/ui/app.ts", "utf8"),
      readFileSync("web/src/ui/platform.ts", "utf8"),
      readFileSync("web/src/ui/legal.ts", "utf8"),
      readFileSync("android/app/src/main/java/com/jrrahman/passtocsv/MainActivity.kt", "utf8")
    ];
    for (const src of sources) {
      expect(hasBanned(src)).toBe(false);
      expect(src).not.toMatch(/openUrl|openAllowlisted|ALLOWED_URLS|legal-url|support-email/);
    }
  });
  it("platform has no openUrl; only Share and Rate (and leave/purge/save) talk to Android", () => {
    const platform = readFileSync("web/src/ui/platform.ts", "utf8");
    expect(platform).not.toMatch(/openUrl/);
    const activity = readFileSync("android/app/src/main/java/com/jrrahman/passtocsv/MainActivity.kt", "utf8");
    expect(activity).toMatch(/"share"/);
    expect(activity).toMatch(/"rate"/);
    expect(activity).not.toMatch(/"open"/);
    expect(hasBanned(activity)).toBe(false);
  });
  it("Full Terms and Privacy open as in-app sheets with the complete bundled text, not a browser link", () => {
    const { root } = boot({ requireTerms: true });
    click(root, "[data-testid=open-terms]");
    const terms = q(root, "[data-testid=sheet-terms]")!.textContent!;
    expect(terms).toContain("Your own file only");
    expect(terms).toContain("developer contact options on the app’s Google Play listing");
    expect(q(root, "a")).toBeNull();
    expect(q(root, "[data-testid=legal-url]")).toBeNull();
    click(root, ".sheet .x");
    click(root, "[data-testid=open-privacy]");
    const privacy = q(root, "[data-testid=sheet-privacy]")!.textContent!;
    expect(privacy).toContain("SILPIN LLC");
    expect(privacy).toContain("does not collect or share personal data");
    expect(hasBanned(privacy)).toBe(false);
    expect(q(root, "a")).toBeNull();
  });
  it("About has no email or GitHub row; Share and Rate remain the only ways out", () => {
    const share = vi.fn(async () => "cancelled" as const);
    const rate = vi.fn(async () => "cancelled" as const);
    const { root } = boot({ platform: { share, rate } });
    click(root, "[data-testid=menu]");
    expect(q(root, "[data-testid=menu-share]")).not.toBeNull();
    expect(q(root, "[data-testid=menu-rate]")).not.toBeNull();
    click(root, "[data-testid=menu-about]");
    expect(q(root, "[data-testid=support-email]")).toBeNull();
    expect(q(root, "[data-testid=legal-url]")).toBeNull();
    expect(q(root, "[data-testid=sheet-about]")!.textContent).toContain("developer contact options on the app’s Google Play listing");
    expect(q(root, "[data-testid=sheet-about]")!.textContent).toContain("Provider: SILPIN LLC");
    expect(q(root, "[data-testid=sheet-about]")!.textContent).toContain("© 2026 SILPIN LLC");
    expect(hasBanned(q(root, "[data-testid=sheet-about]")!.textContent!)).toBe(false);
  });
});

describe("2.0.31: terms additions and conspicuous as-is / liability", () => {
  it("terms version is 4 so earlier versions re-accept", () => {
    expect(TERMS_VERSION).toBe("4");
    localStorage.setItem(TERMS_KEY, "2");
    const { root } = boot({ requireTerms: true });
    expect(q(root, "[data-testid=stage-terms]")).not.toBeNull();
  });
  it("the first-run summary mentions keeping the .spass file, and the button stays Agree and continue", () => {
    const { root } = boot({ requireTerms: true });
    const stage = q(root, "[data-testid=stage-terms]")!.textContent!;
    expect(stage).toMatch(/Keep your \.spass file until you have confirmed the import/);
    expect(q(root, "[data-testid=agree-terms]")!.textContent).toBe("Agree and continue");
  });
  it("Full Terms shows the new clauses and paints AS IS and LIABILITY as conspicuous caps", () => {
    const { root } = boot({ requireTerms: true });
    click(root, "[data-testid=open-terms]");
    const sheet = q(root, "[data-testid=sheet-terms]")!;
    const text = sheet.textContent!;
    expect(text).toContain("Conversion and import");
    expect(text).toContain("Keep your .spass file until you have confirmed the import");
    expect(text).toContain("AS IS / NO WARRANTY");
    expect(text).toContain("SPCC IS PROVIDED");
    expect(text).toContain("SILPIN LLC’S LIABILITY IS LIMITED TO THE PRICE YOU PAID");
    expect(text).toContain("satisfactory quality and as described");
    expect(text).toContain("If we change these terms");
    expect(text).toContain("old enough to enter a binding contract");
    expect(text).toContain("tapping Agree and continue");
    expect(text).toContain("If a court finds any part of these terms unenforceable");
    expect(hasBanned(text)).toBe(false);
    const blocks = sheet.querySelectorAll(".legal-conspicuous");
    expect(blocks.length).toBe(2);
    const joined = [...blocks].map((el) => el.textContent ?? "").join(" ");
    expect(joined).toMatch(/AS IS \/ NO WARRANTY/);
    expect(joined).toMatch(/SILPIN LLC’S LIABILITY IS LIMITED/);
    expect(joined).not.toMatch(/This does not limit rights/);
  });
});

describe("2.0.32: SILPIN LLC is the provider and copyright holder", () => {
  it("terms version 4 re-prompts someone who accepted version 3", () => {
    expect(TERMS_VERSION).toBe("4");
    localStorage.setItem(TERMS_KEY, "3");
    const { root } = boot({ requireTerms: true });
    expect(q(root, "[data-testid=stage-terms]")).not.toBeNull();
  });
  it("Terms and Privacy name SILPIN LLC, including the agreement and the caps blocks", () => {
    expect(TERMS_MD).toContain("Provider: SILPIN LLC");
    expect(TERMS_MD).toContain("SPCC IS PROVIDED BY SILPIN LLC");
    expect(TERMS_MD).toContain("SILPIN LLC’S LIABILITY IS LIMITED");
    expect(TERMS_MD).toContain("agreement between you and SILPIN LLC");
    expect(PRIVACY_MD).toContain("Provider: SILPIN LLC");
    expect(PRIVACY_MD).toContain("SILPIN LLC provides and operates Spcc");
    expect(TERMS_MD).not.toMatch(/Jrrahman01|d\/b\/a|SilpinTech/i);
    expect(PRIVACY_MD).not.toMatch(/Jrrahman01|d\/b\/a|SilpinTech/i);
  });
  it("LICENSE and NOTICE copyright is SILPIN LLC and LICENSE stays MIT", () => {
    const license = readFileSync("LICENSE", "utf8");
    const notice = readFileSync("NOTICE", "utf8");
    expect(license.startsWith("MIT License\n")).toBe(true);
    expect(license).toContain("Copyright (c) 2026 SILPIN LLC");
    expect(notice).toContain("© 2026 SILPIN LLC");
  });
  it("Android TERMS_SUMMARY and rendered first-run Terms screen match iOS SILPIN LLC wording while keeping Google Play", () => {
    const joined = TERMS_SUMMARY.join(" ");
    expect(joined).toContain("SILPIN LLC provides and operates Spcc. These terms are the agreement between you and SILPIN LLC.");
    expect(joined).toContain("Spcc is provided by SILPIN LLC “as is”, with no warranties.");
    expect(joined).toContain("SILPIN LLC’s liability is limited to the price you paid");
    expect(joined).toContain("Google Play");
    expect(joined).not.toMatch(/App Store|Jrrahman01|d\/b\/a|SilpinTech/i);
    expect(joined).not.toContain("Juel " + "Hossain");
    expect(hasBanned(joined)).toBe(false);

    const { root } = boot({ requireTerms: true });
    const stage = q(root, "[data-testid=stage-terms]")!.textContent!;
    expect(stage).toContain("SILPIN LLC provides and operates Spcc. These terms are the agreement between you and SILPIN LLC.");
    expect(stage).toContain("Spcc is provided by SILPIN LLC “as is”, with no warranties.");
    expect(stage).toContain("SILPIN LLC’s liability is limited to the price you paid");
    expect(stage).toContain("Google Play");
    expect(stage).not.toContain("App Store");
  });
});
