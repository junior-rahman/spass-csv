/** Canonical legal text, kept in sync with TERMS.md, PRIVACY.md, and LICENSES.md (see web/test/legal-2029.test.ts). */
export const TERMS_VERSION = "1";
export const TERMS_UPDATED = "2 December 2026";

export const SAMSUNG_TRADEMARK =
  "Samsung, Samsung Pass, and related marks are trademarks of Samsung Electronics Co., Ltd. Spcc is an independent app and is not affiliated with, endorsed by, or sponsored by Samsung.";

export const COMPAT_TRADEMARK =
  "1Password, Google, Apple and Bitwarden names are trademarks of their owners; mentioned only to describe compatibility; no affiliation or endorsement.";

export const SUPPORT_EMAIL = "jrrahman01@gmail.com";
export const DEVELOPER = "Jrrahman01 / Juel Hossain";

export const TERMS_URL = "https://github.com/junior-rahman/spass-csv/blob/main/TERMS.md";
export const PRIVACY_URL = "https://github.com/junior-rahman/spass-csv/blob/main/PRIVACY.md";
export const LICENSES_URL = "https://github.com/junior-rahman/spass-csv/blob/main/LICENSES.md";
export const MAILTO_SUPPORT = `mailto:${SUPPORT_EMAIL}`;

/** The only URLs the app will ask the system to open, and only when the user taps them. */
export const ALLOWED_URLS: readonly string[] = [TERMS_URL, PRIVACY_URL, LICENSES_URL, MAILTO_SUPPORT];

export const TERMS_MD = `# Terms of Use

Spcc (Spass to CSV Converter)  
Last updated: 2 December 2026

These terms are written in plain English. They are not legal advice, and they have not been reviewed by a lawyer.

## 1. Your own file only

Use Spcc only on a Samsung Pass .spass export that you made, or that you have the right to use. Do not use it on someone else’s export without their permission.

## 2. The CSV is plaintext

When you save a CSV, it holds passwords and other data in plain text. Anyone who gets that file can read them. Import it into your password manager, then delete the CSV (and the .spass file if you no longer need it).

## 3. As is, no warranties

Spcc is provided “as is”, with no warranties of any kind, whether express or implied, including merchantability, fitness for a particular purpose, and non-infringement, to the fullest extent the law allows.

## 4. Liability

If something goes wrong, our liability to you is limited to the price you paid for the app. We are not liable for indirect, incidental, special, consequential, or lost-data damages, even if we were told they might happen.

Nothing in these terms limits rights that the law does not let you waive or limit — including mandatory consumer rights in the EU, the UK, and similar protections where you live.

## 5. Refunds

Refunds go through Google Play’s refund process. If you need help after that, email jrrahman01@gmail.com.

## 6. The law that applies

These terms are governed by the laws of the State of New York, USA, without removing any mandatory consumer protections that apply where you live.

## 7. Trademarks

Samsung, Samsung Pass, and related marks are trademarks of Samsung Electronics Co., Ltd. Spcc is an independent app and is not affiliated with, endorsed by, or sponsored by Samsung.

1Password, Google, Apple and Bitwarden names are trademarks of their owners; mentioned only to describe compatibility; no affiliation or endorsement.

Developer: Jrrahman01 / Juel Hossain  
Contact: jrrahman01@gmail.com
`;

export const PRIVACY_MD = `# Privacy Policy

Spcc (Spass to CSV Converter)  
Developer: Jrrahman01 / Juel Hossain  
Contact: jrrahman01@gmail.com  
Last updated: 2 December 2026

This policy describes what Spcc does with your information. It is written in plain English. It is not legal advice, and it has not been reviewed by a lawyer.

## No collection, no upload

Spcc does not collect, upload, or transmit your .spass file, your export password, or the logins, cards, notes, or addresses in it. Conversion happens on your device. Nothing is uploaded.

The app has no accounts, no sign-in, no ads, no analytics, no crash reporting, and no telemetry.

## What stays on your device

The app stores 3 settings on your device, in the app’s local storage only:

1. The last password-manager format you chose.
2. That you have seen the first-run walkthrough.
3. That you agreed to the Terms of Use, and which version of the terms you agreed to (so a later terms change can ask again).

Unlocked vault data stays in memory only. It is cleared when you tap Change file or leave the app. On the Android app, leaving or changing file also clears the WebView cache and any unsaved CSV waiting to be written. The 3 settings above are kept.

A CSV is written only when you tap Save CSV and confirm, and only to the location you pick. The CSV is plain text: import it into your password manager, then delete it.

## Network use

The Android app’s INTERNET permission is used only by Google Play: to check for and apply in-app updates, and to show the Google Play rating dialog when you tap Rate. The WebView that does the conversion has no network access. The web page blocks all network requests with its Content-Security-Policy.

Share, Rate, and the Terms, Privacy, and license links on GitHub open only when you tap them. Share uses the system share sheet; the app does not see who you share with. Rate uses Google Play In-App Review, or opens the Play listing. Any rating or review is made under your Google account, not sent to the app.

The Android app also opts its WebView out of Android System WebView usage metrics and Safe Browsing lookups (it only shows the app’s own bundled pages). Autofill is turned off inside the app, so Google or Samsung Pass autofill services are not offered a chance to save or fill passwords while you edit logins. The export password also cannot be autofilled from a password manager. Screenshots are blocked while the Android app is open.

The app never downloads or installs APKs itself. This repository does not publish prebuilt APKs or AABs.

## Payments, email, and sharing

Google handles payments through Google Play. Spcc does not see your payment details.

If you email jrrahman01@gmail.com for support or a refund question, that email is kept only to reply.

We do not sell or share your personal information. We do not have your vault data to sell or share.

## Public copy

A public copy of this policy is at https://github.com/junior-rahman/spass-csv/blob/main/PRIVACY.md

## Trademarks

Samsung, Samsung Pass, and related marks are trademarks of Samsung Electronics Co., Ltd. Spcc is an independent app and is not affiliated with, endorsed by, or sponsored by Samsung.

1Password, Google, Apple and Bitwarden names are trademarks of their owners; mentioned only to describe compatibility; no affiliation or endorsement.
`;

export const LICENSES_MD = `# Open source licenses

Spcc is open source under the MIT License. Copyright 2026 Juel Hossain. The full license text is in LICENSE.

The Android app and the web page also include the third-party software below. This list matches what is declared in the Android Gradle build and what is actually shipped in the web bundle.

## MIT License — Spcc

Spcc (this app and its source) is licensed under the MIT License. See LICENSE.

## Apache License 2.0 — Android libraries

These libraries are declared as direct dependencies of the Android app and are licensed under the Apache License, Version 2.0:

- AndroidX Activity (androidx.activity:activity)
- AndroidX WebKit (androidx.webkit:webkit)
- AndroidX Fragment (androidx.fragment:fragment)
- Google Play In-App Updates (com.google.android.play:app-update)
- Google Play In-App Review (com.google.android.play:review)

They may pull in other AndroidX, Kotlin, and Google Play libraries, which are also licensed under the Apache License, Version 2.0, including the Kotlin standard library and AndroidX Core, Annotation, Collection, Concurrent, Lifecycle, SavedState, and related modules.

A copy of the Apache License 2.0 is at https://www.apache.org/licenses/LICENSE-2.0

## SIL Open Font License 1.1 — Outfit

The Outfit typeface is bundled in the app (as local font files; no font is fetched from the network). Outfit is Copyright 2021 The Outfit Project Authors and is licensed under the SIL Open Font License, Version 1.1. A copy of the license is at https://openfontlicense.org/open-font-license-official-text/

## Web JavaScript

The shipped web bundle contains only Spcc’s own TypeScript, compiled to JavaScript. No third-party JavaScript libraries are included in the bundle. Development tools (for example TypeScript, esbuild, and Vitest) are used to build and test the project and are not shipped in the app.

## Where to read this in the app

In Spcc, open the menu (⋮) → About & privacy → Open source licenses.

A public copy is at https://github.com/junior-rahman/spass-csv/blob/main/LICENSES.md
`;

/** Short first-run summary (full text is TERMS.md, shown in a sheet). */
export const TERMS_SUMMARY: readonly string[] = [
  "Use Spcc only on your own .spass export, or one you have the right to use.",
  "The CSV is plaintext. Import it into your password manager, then delete it.",
  "Spcc is provided “as is”, without warranties.",
  "Liability is limited to the price you paid, and does not cover indirect or consequential damages, without limiting rights you cannot waive (for example, EU and UK consumer rights).",
  "Refunds go through Google Play’s refund process. If you need help after that, email jrrahman01@gmail.com.",
  "These terms are governed by New York law, without removing mandatory local consumer protections."
];

const OL = /^\d+\. /;

export type MdNode =
  | { kind: "h1" | "h2" | "p"; text: string }
  | { kind: "ul" | "ol"; items: string[] };

/** Small, safe Markdown subset used for the in-app legal sheets (headings, paragraphs, lists). */
export function parseMarkdown(md: string): MdNode[] {
  const nodes: MdNode[] = [];
  const lines = md.replace(/\r\n/g, "\n").split("\n");
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (!line.trim()) { i += 1; continue; }
    if (line.startsWith("# ")) { nodes.push({ kind: "h1", text: line.slice(2).trim() }); i += 1; continue; }
    if (line.startsWith("## ")) { nodes.push({ kind: "h2", text: line.slice(3).trim() }); i += 1; continue; }
    if (line.startsWith("- ")) {
      const items: string[] = [];
      while (i < lines.length && lines[i].startsWith("- ")) { items.push(lines[i].slice(2).trim()); i += 1; }
      nodes.push({ kind: "ul", items });
      continue;
    }
    if (OL.test(line)) {
      const items: string[] = [];
      while (i < lines.length && OL.test(lines[i])) { items.push(lines[i].replace(OL, "").trim()); i += 1; }
      nodes.push({ kind: "ol", items });
      continue;
    }
    const parts: string[] = [line.trim()];
    i += 1;
    while (i < lines.length && lines[i].trim() && !lines[i].startsWith("#") && !lines[i].startsWith("- ") && !OL.test(lines[i])) {
      parts.push(lines[i].trim());
      i += 1;
    }
    nodes.push({ kind: "p", text: parts.join(" ") });
  }
  return nodes;
}
