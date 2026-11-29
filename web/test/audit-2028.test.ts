// @vitest-environment jsdom
// 2.0.28: flagged logins never block Save. Every destination: Review · Save anyway · Delete all flagged (Undo). Fake data only.
import { webcrypto } from "node:crypto";
import { encryptSpass, needsLookCopy, parseSpassText, toVault, type FormatId } from "../src/lib";
import { bytesToBase64 } from "../src/lib/bytes";
import { mount } from "../src/ui/app";
import { FORMAT_KEY } from "../src/ui/prefs";
import { TEST_PASSWORD } from "./helpers";

Object.defineProperty(globalThis, "crypto", { value: webcrypto, configurable: true });
const b64 = (v: string) => bytesToBase64(new TextEncoder().encode(v));
const HEAD = "title;host_url;username_value;password_value;credential_memo;otp;app_name;package_name";
const row = (...cells: string[]) => cells.map((c) => (c ? b64(c) : "")).join(";");
const plain = (rows: string[]) => ["25", "true;true;true;true", "false", "next_table", HEAD, ...rows, ""].join("\n");
const ALL: FormatId[] = ["1password", "google", "apple", "bitwarden", "other"];

// Ready, then three flagged (no website; nothing but a password; no username), then ready.
const ROWS = [
  row("Shop", "https://shop.example", "s@example.test", "shop-pw", "", "", "", ""),
  row("Bank", "", "jsmith", "bank-pw", "", "", "", ""),
  row("", "", "", "lost-pw", "", "", "", ""),
  row("Pin", "https://pin.example", "", "pin-pw", "", "", "", ""),
  row("Mail", "https://mail.example", "m@example.test", "mail-pw", "", "", "", "")
];

async function boot(format: FormatId, rows = ROWS) {
  localStorage.setItem(FORMAT_KEY, format);
  document.body.innerHTML = '<main id="app"></main>';
  const root = document.getElementById("app")!;
  const saves: { fileName: string; csv: string }[] = [];
  mount(root, { platform: { save: async (fileName, csv) => { saves.push({ fileName, csv }); return true; } } });
  const input = root.querySelector<HTMLInputElement>("#spass-file")!;
  Object.defineProperty(input, "files", { value: [new File([await encryptSpass(plain(rows), TEST_PASSWORD)], "a.spass")], configurable: true });
  input.dispatchEvent(new Event("change"));
  await vi.waitFor(() => expect(root.querySelector("#spass-password")).not.toBeNull());
  const pw = root.querySelector<HTMLInputElement>("#spass-password")!;
  pw.value = TEST_PASSWORD;
  pw.dispatchEvent(new Event("input"));
  root.querySelector<HTMLButtonElement>("[data-testid=convert]")!.click();
  await vi.waitFor(() => expect(root.querySelector("[data-testid=vault]")).not.toBeNull());
  return { root, saves };
}
const q = (sel: string) => document.querySelector<HTMLElement>(sel);
const click = (sel: string) => q(sel)!.click();
const passwords = (csv: string) => ["shop-pw", "bank-pw", "lost-pw", "pin-pw", "mail-pw"].filter((p) => csv.includes(p));
const count = (csv: string, s: string) => csv.split(s).length - 1;

afterEach(() => localStorage.clear());

describe("review sheet: same three actions for every destination", () => {
  it.each(ALL)("%s: Review · Save anyway · Delete all flagged (danger) · Cancel", async (f) => {
    const { saves } = await boot(f);
    click("[data-testid=save]");
    const sheet = q("[data-testid=sheet-needs-look]")!;
    expect(sheet).not.toBeNull();
    const buttons = [...sheet.querySelectorAll<HTMLButtonElement>(".acts button")].map((b) => [b.dataset.testid, b.textContent, b.className]);
    expect(buttons.map((b) => b[0])).toEqual(["review", "save-anyway", "delete-flagged", "look-cancel"]);
    expect(buttons[2]).toEqual(["delete-flagged", "Delete all flagged", "danger-btn"]);
    expect(sheet.querySelector("[data-testid=clear]")).toBeNull();
    expect(saves).toHaveLength(0);
  });

  it.each(ALL)("%s: Save anyway writes every login as-is — blanks stay blank, never a placeholder", async (f) => {
    const { saves } = await boot(f);
    click("[data-testid=save]");
    click("[data-testid=save-anyway]");
    expect(q("[data-testid=sheet-save]")).not.toBeNull();
    click("[data-testid=confirm-save]");
    await vi.waitFor(() => expect(saves).toHaveLength(1));
    const csv = saves[0].csv;
    expect(passwords(csv)).toEqual(["shop-pw", "bank-pw", "lost-pw", "pin-pw", "mail-pw"]);
    expect(csv).not.toMatch(/no title|no username|no url|Untitled/);
    // The password-only login is a row of blank cells around its password.
    const lost = csv.split("\r\n").find((l) => l.includes("lost-pw"))!;
    expect(lost.replace("lost-pw", "").replace(/[,0]|login/g, "")).toBe("");
  });

  it.each(ALL)("%s: Delete all flagged removes only flagged logins and opens the Save confirm", async (f) => {
    const { root, saves } = await boot(f);
    click("[data-testid=save]");
    click("[data-testid=delete-flagged]");
    expect(q("[data-testid=sheet-save]")).not.toBeNull();
    expect(root.querySelector("[data-testid=needs-look]")).toBeNull();
    expect(q("[data-testid=snackbar]")!.textContent).toMatch(/Deleted \d logins?Undo/);
    click("[data-testid=confirm-save]");
    await vi.waitFor(() => expect(saves).toHaveLength(1));
    const kept = passwords(saves[0].csv);
    expect(kept).toContain("shop-pw");
    expect(kept).toContain("mail-pw");
    expect(kept).not.toContain("lost-pw");
    expect(kept).not.toContain("bank-pw");
  });
});

describe("Undo after Delete all flagged", () => {
  it("restores the flagged logins in their old places; the stale Save confirm closes; the next save has each login once", async () => {
    const { root, saves } = await boot("1password");
    click("[data-testid=save]");
    click("[data-testid=delete-flagged]");
    click("[data-testid=undo]");
    expect(q("[data-testid=sheet-save]")).toBeNull();
    expect(root.querySelector("[data-testid=needs-look]")).not.toBeNull();
    click("[data-testid=save]");
    click("[data-testid=save-anyway]");
    click("[data-testid=confirm-save]");
    await vi.waitFor(() => expect(saves).toHaveLength(1));
    expect(passwords(saves[0].csv)).toEqual(["shop-pw", "bank-pw", "lost-pw", "pin-pw", "mail-pw"]);
    for (const p of ["shop-pw", "bank-pw", "lost-pw", "pin-pw", "mail-pw"]) expect(count(saves[0].csv, p)).toBe(1);
  });

  it("keeps an edit made to a remaining login after the delete", async () => {
    const { saves } = await boot("1password");
    click("[data-testid=save]");
    click("[data-testid=delete-flagged]");
    click("[data-testid=sheet-save] .ghost"); // Cancel the Save confirm; the Undo snackbar stays
    click("[data-testid=browse-logins]");
    [...document.querySelectorAll<HTMLElement>("[data-testid=login]")].find((b) => b.textContent!.startsWith("S"))!.click();
    const title = q("#edit-title") as HTMLInputElement;
    title.value = "Shop renamed";
    title.dispatchEvent(new Event("input"));
    click("[data-testid=edit-save]");
    click("[data-testid=sheet-browse] .x");
    click("[data-testid=undo]");
    click("[data-testid=save]");
    click("[data-testid=save-anyway]");
    click("[data-testid=confirm-save]");
    await vi.waitFor(() => expect(saves).toHaveLength(1));
    expect(saves[0].csv).toContain("Shop renamed");
    expect(saves[0].csv).toMatch(/^Shop renamed,https:\/\/shop\.example,/m);
    expect(saves[0].csv).not.toMatch(/^Shop,/m);
    expect(passwords(saves[0].csv)).toEqual(["shop-pw", "bank-pw", "lost-pw", "pin-pw", "mail-pw"]);
  });

  it("when every login was flagged: nothing to save until Undo; Undo brings them all back", async () => {
    const { root, saves } = await boot("1password", [row("", "", "", "a-pw", "", "", "", ""), row("B", "", "b", "b-pw", "", "", "", "")]);
    click("[data-testid=save]");
    click("[data-testid=delete-flagged]");
    expect(q("[data-testid=sheet-save]")).toBeNull();
    click("[data-testid=undo]");
    click("[data-testid=save]");
    click("[data-testid=save-anyway]");
    click("[data-testid=confirm-save]");
    await vi.waitFor(() => expect(saves).toHaveLength(1));
    expect(saves[0].csv).toContain("a-pw");
    expect(saves[0].csv).toContain("b-pw");
    expect(root.querySelector("[data-testid=vault]")).not.toBeNull();
  });
});

describe("needsLookCopy: what the chosen importer may drop (truthful, hedged)", () => {
  const v = () => toVault(parseSpassText(plain(ROWS)));
  const flagged = (f: FormatId) => v().logins.filter((l) => ["bank-pw", "lost-pw", "pin-pw"].includes(l.password));
  it("Google: can't import without a website; lists those as not imported", () => {
    const text = needsLookCopy(flagged("google"), "google");
    expect(text).toContain("Google Password Manager can't import a login without a website");
    expect(text).toContain("save anyway with the missing fields left blank");
  });
  it("Apple: may skip without a website or username", () => {
    expect(needsLookCopy(flagged("apple"), "apple")).toContain("Apple Passwords may skip a login without a website or username.");
  });
  it("1Password: may not import without a title or username", () => {
    expect(needsLookCopy(flagged("1password"), "1password")).toContain("1Password may not import a login without a title or username.");
  });
  it("Bitwarden: names a titleless login --", () => {
    expect(needsLookCopy(flagged("bitwarden"), "bitwarden")).toContain("Bitwarden names a login without a title “--”.");
  });
  it("Other: some apps skip blank rows; one login reads in the singular", () => {
    const one = needsLookCopy(flagged("other").slice(0, 1), "other");
    expect(one).toMatch(/^This login is missing a website\. Some apps skip rows with blank fields\. Fix it, delete it, or save anyway/);
  });
  it("lists every missing field with an Oxford comma", () => {
    expect(needsLookCopy(flagged("1password"), "1password")).toMatch(/^These logins are missing a title, username, or website\./);
  });
  it("a long Google note reads as 'has a note…'", () => {
    const long = { ...v().logins[0], note: "a".repeat(1001) };
    expect(needsLookCopy([long], "google")).toMatch(/^This login has a note over Google's 1,000-character limit\./);
  });
});
