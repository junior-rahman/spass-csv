/** Canonical legal text, kept in sync with TERMS.md, PRIVACY.md, and LICENSES.md (see web/test/legal-2029.test.ts). */
export const TERMS_VERSION = "4";
export const TERMS_UPDATED = "8 December 2026";

export const SAMSUNG_TRADEMARK =
  "Samsung, Samsung Pass, and related marks are trademarks of Samsung Electronics Co., Ltd. Spcc is an independent app and is not affiliated with, endorsed by, or sponsored by Samsung.";

export const COMPAT_TRADEMARK =
  "1Password, Google, Apple and Bitwarden names are trademarks of their owners; mentioned only to describe compatibility; no affiliation or endorsement.";

export const DEVELOPER = "SILPIN LLC";

export const TERMS_MD = `# Terms of Use

Spcc  
Provider: SILPIN LLC  
Last updated: 8 December 2026

These terms are written in plain English. They are not legal advice, and they have not been reviewed by a lawyer.

**Your own file only.** Use Spcc only on a Samsung Pass .spass export that you made, or that you have the right to use.

**The CSV is plaintext.** A saved CSV is plain text and can be read by anyone who has it. Import it into your password manager, then delete the CSV (and the .spass file if you no longer need it).

**Conversion and import.** Spcc does not promise that conversion will be complete or error-free, or that a password manager will import every row. Keep your .spass file until you have confirmed the import. Spcc is not a security audit and does not guarantee the safety of your passwords.

**AS IS / NO WARRANTY. SPCC IS PROVIDED BY SILPIN LLC “AS IS”, WITH NO WARRANTIES OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE, AND NON-INFRINGEMENT, TO THE FULLEST EXTENT THE LAW ALLOWS.**

**LIABILITY. SILPIN LLC’S LIABILITY IS LIMITED TO THE PRICE YOU PAID FOR THE APP. WE ARE NOT LIABLE FOR INDIRECT, INCIDENTAL, SPECIAL, CONSEQUENTIAL, OR LOST-DATA DAMAGES, EVEN IF WE WERE TOLD THEY MIGHT HAPPEN.**

This does not limit rights the law does not let you waive, including mandatory consumer rights in the EU, the UK, and where you live. In the EU and the UK, you keep your statutory rights that digital content be of satisfactory quality and as described; those rights cannot be excluded.

**Refunds and support.** Refunds go through Google Play’s refund process. For questions or support, use the developer contact options on the app’s Google Play listing.

**Governing law.** These terms are governed by the laws of the State of New York, USA, without removing mandatory consumer protections that apply where you live.

**Changes.** If we change these terms, the app will ask you to agree to the new version before you use it. If you do not agree, do not use the app. You can request a refund through Google Play.

**Age.** You must be old enough to enter a binding contract where you live (in the US, that is usually 18). Spcc is not directed at children.

**Acceptance.** You accept these terms by tapping Agree and continue.

**Other terms.** If a court finds any part of these terms unenforceable, the rest still applies. These terms, together with the Privacy Policy and your purchase through Google Play, are the agreement between you and SILPIN LLC for using Spcc.

Samsung, Samsung Pass, and related marks are trademarks of Samsung Electronics Co., Ltd. Spcc is an independent app and is not affiliated with, endorsed by, or sponsored by Samsung.

1Password, Google, Apple and Bitwarden names are trademarks of their owners; mentioned only to describe compatibility; no affiliation or endorsement.
`;

export const PRIVACY_MD = `# Privacy Policy

Spcc  
Provider: SILPIN LLC  
Last updated: 8 December 2026

This policy describes how Spcc handles information. It is not legal advice, and it has not been reviewed by a lawyer.

**Provider.** SILPIN LLC provides and operates Spcc. For privacy questions, use the developer contact options on the app’s Google Play listing.

**Access and collection.** Spcc reads the .spass file you choose and decrypts it on this device with the export password you type. That file can contain logins, cards, notes, and addresses. This processing stays on the device. Nothing is uploaded. The app does not collect or share personal data. It has no accounts, ads, analytics, crash reporting, or telemetry.

**On this device.** Three settings are stored only locally: the last password-manager format you chose, that you have seen the first-run walkthrough, and that you agreed to the Terms of Use (and which version). Unlocked vault data stays in memory and is cleared when you change file or leave the app. A CSV is written only when you confirm Save CSV, to the location you pick, and is plain text — delete it after you import it.

**Network and payments.** The Android app’s INTERNET permission is used only by Google Play, for in-app updates and for the rating dialog if you tap Rate. The WebView that converts your file has no network access. Google handles payments through Google Play; Spcc does not see your payment details. We do not sell or share personal information.

**Retention.** We store no account or vault data on our servers, so there is nothing there to delete. Leaving the app or changing file clears vault data from memory. The three settings remain until you clear the app’s storage.

Samsung, Samsung Pass, and related marks are trademarks of Samsung Electronics Co., Ltd. Spcc is an independent app and is not affiliated with, endorsed by, or sponsored by Samsung.

1Password, Google, Apple and Bitwarden names are trademarks of their owners; mentioned only to describe compatibility; no affiliation or endorsement.
`;

export const LICENSES_MD = `# Open source licenses

Spcc is open source under the MIT License. The full license text is in LICENSE.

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
`;

/** Short first-run summary (full text is TERMS.md, shown in a sheet). */
export const TERMS_SUMMARY: readonly string[] = [
  "SILPIN LLC provides and operates Spcc. These terms are the agreement between you and SILPIN LLC.",
  "Use Spcc only on your own .spass export, or one you have the right to use.",
  "The CSV is plaintext. Import it into your password manager, then delete it. Keep your .spass file until you have confirmed the import.",
  "Spcc is provided by SILPIN LLC “as is”, with no warranties.",
  "SILPIN LLC’s liability is limited to the price you paid, and does not cover indirect or consequential damages, without limiting rights you cannot waive (for example, EU and UK consumer rights).",
  "Refunds go through Google Play’s refund process. For questions or support, use the developer contact options on the app’s Google Play listing.",
  "These terms are governed by New York law, without removing mandatory local consumer protections."
];

export const IOS_TERMS_MD = `# Terms of Use

Spcc  
Provider: SILPIN LLC  
Last updated: 8 December 2026

These terms are written in plain English. They are not legal advice, and they have not been reviewed by a lawyer.

**Your own file only.** Use Spcc only on a Samsung Pass .spass export that you made, or that you have the right to use.

**The CSV is plaintext.** A saved CSV is plain text and can be read by anyone who has it. Import it into your password manager, then delete the CSV (and the .spass file if you no longer need it).

**Conversion and import.** Spcc does not promise that conversion will be complete or error-free, or that a password manager will import every row. Keep your .spass file until you have confirmed the import. Spcc is not a security audit and does not guarantee the safety of your passwords.

**AS IS / NO WARRANTY. SPCC IS PROVIDED BY SILPIN LLC “AS IS”, WITH NO WARRANTIES OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE, AND NON-INFRINGEMENT, TO THE FULLEST EXTENT THE LAW ALLOWS.**

**LIABILITY. SILPIN LLC’S LIABILITY IS LIMITED TO THE PRICE YOU PAID FOR THE APP. WE ARE NOT LIABLE FOR INDIRECT, INCIDENTAL, SPECIAL, CONSEQUENTIAL, OR LOST-DATA DAMAGES, EVEN IF WE WERE TOLD THEY MIGHT HAPPEN.**

This does not limit rights the law does not let you waive, including mandatory consumer rights in the EU, the UK, and where you live. In the EU and the UK, you keep your statutory rights that digital content be of satisfactory quality and as described; those rights cannot be excluded.

**Refunds and support.** Refunds go through Apple’s App Store refund process. For questions or support, use the developer contact options on the app’s App Store listing.

**Governing law.** These terms are governed by the laws of the State of New York, USA, without removing mandatory consumer protections that apply where you live.

**Changes.** If we change these terms, the app will ask you to agree to the new version before you use it. If you do not agree, do not use the app. You can request a refund through the App Store.

**Age.** You must be old enough to enter a binding contract where you live (in the US, that is usually 18). Spcc is not directed at children.

**Acceptance.** You accept these terms by tapping Agree and continue.

**Other terms.** If a court finds any part of these terms unenforceable, the rest still applies. These terms, together with the Privacy Policy and your purchase through the App Store, are the agreement between you and SILPIN LLC for using Spcc.

Samsung, Samsung Pass, and related marks are trademarks of Samsung Electronics Co., Ltd. Spcc is an independent app and is not affiliated with, endorsed by, or sponsored by Samsung.

1Password, Google, Apple and Bitwarden names are trademarks of their owners; mentioned only to describe compatibility; no affiliation or endorsement.
`;

export const IOS_PRIVACY_MD = `# Privacy Policy

Spcc  
Provider: SILPIN LLC  
Last updated: 8 December 2026

This policy describes how Spcc handles information. It is not legal advice, and it has not been reviewed by a lawyer.

**Provider.** SILPIN LLC provides and operates Spcc. For privacy questions, use the developer contact options on the app’s App Store listing.

**Access and collection.** Spcc reads the .spass file you choose and decrypts it on this device with the export password you type. That file can contain logins, cards, notes, and addresses. This processing stays on the device. Nothing is uploaded. The app does not collect or share personal data. It has no accounts, ads, analytics, crash reporting, or telemetry.

**On this device.** Three settings are stored only locally: the last password-manager format you chose, that you have seen the first-run walkthrough, and that you agreed to the Terms of Use (and which version). Unlocked vault data stays in memory and is cleared when you change file or leave the app. A CSV is written only when you confirm Save CSV, to the location you pick, and is plain text — delete it after you import it.

**Network and payments.** The iOS app performs all conversion offline on your device and has no network access for file conversion. Apple handles payments and optional in-app rating prompts through the App Store and StoreKit; Spcc does not see your payment details. We do not sell or share personal information.

**Retention.** We store no account or vault data on our servers, so there is nothing there to delete. Leaving the app or changing file clears vault data from memory. The three settings remain until you clear the app’s storage or delete the app.

Samsung, Samsung Pass, and related marks are trademarks of Samsung Electronics Co., Ltd. Spcc is an independent app and is not affiliated with, endorsed by, or sponsored by Samsung.

1Password, Google, Apple and Bitwarden names are trademarks of their owners; mentioned only to describe compatibility; no affiliation or endorsement.
`;

export const IOS_LICENSES_MD = `# Open source licenses

Spcc is open source under the MIT License. The full license text is in LICENSE.

The iOS app uses only Apple’s system frameworks (SwiftUI, UIKit, WebKit, StoreKit, and UniformTypeIdentifiers) with no third-party Swift packages, plus the bundled Outfit typeface and Spcc’s own compiled TypeScript.

## MIT License — Spcc

Spcc (this app and its source) is licensed under the MIT License. See LICENSE.

## SIL Open Font License 1.1 — Outfit

The Outfit typeface is bundled in the app (as local font files; no font is fetched from the network). Outfit is Copyright 2021 The Outfit Project Authors and is licensed under the SIL Open Font License, Version 1.1. A copy of the license is at https://openfontlicense.org/open-font-license-official-text/

## Web JavaScript

The shipped web bundle contains only Spcc’s own TypeScript, compiled to JavaScript. No third-party JavaScript libraries are included in the bundle. Development tools (for example TypeScript, esbuild, and Vitest) are used to build and test the project and are not shipped in the app.

## Where to read this in the app

In Spcc, open the menu (⋮) → About & privacy → Open source licenses.
`;

export const IOS_TERMS_SUMMARY: readonly string[] = [
  "SILPIN LLC provides and operates Spcc. These terms are the agreement between you and SILPIN LLC.",
  "Use Spcc only on your own .spass export, or one you have the right to use.",
  "The CSV is plaintext. Import it into your password manager, then delete it. Keep your .spass file until you have confirmed the import.",
  "Spcc is provided by SILPIN LLC “as is”, with no warranties.",
  "SILPIN LLC’s liability is limited to the price you paid, and does not cover indirect or consequential damages, without limiting rights you cannot waive (for example, EU and UK consumer rights).",
  "Refunds go through Apple’s App Store refund process. For questions or support, use the developer contact options on the app’s App Store listing.",
  "These terms are governed by New York law, without removing mandatory local consumer protections."
];

export interface StoreLegalCopy {
  termsMd: string;
  privacyMd: string;
  licensesMd: string;
  termsSummary: readonly string[];
  shareSub: string;
  aboutIntro: string;
  aboutRefunds: string;
}

export function legalForStore(store: "play" | "appstore" = "play"): StoreLegalCopy {
  if (store === "appstore") {
    return {
      termsMd: IOS_TERMS_MD,
      privacyMd: IOS_PRIVACY_MD,
      licensesMd: IOS_LICENSES_MD,
      termsSummary: IOS_TERMS_SUMMARY,
      shareSub: "Send the App Store link",
      aboutIntro: "Spcc (Spass to CSV Converter) converts a Samsung Pass .spass export on this device. Nothing is uploaded. No accounts, analytics, or telemetry. When you tap Rate, the iOS app may ask StoreKit to show Apple’s rating prompt. Share and Rate open only when you tap them. Terms, the Privacy Policy, and open source licenses are shown in the app. Conversion stays on-device and the WebView has no network access.",
      aboutRefunds: "Refunds go through Apple’s App Store refund process. For questions or support, use the developer contact options on the app’s App Store listing."
    };
  }
  return {
    termsMd: TERMS_MD,
    privacyMd: PRIVACY_MD,
    licensesMd: LICENSES_MD,
    termsSummary: TERMS_SUMMARY,
    shareSub: "Send the Google Play link",
    aboutIntro: "Spcc (Spass to CSV Converter) converts a Samsung Pass .spass export on this device. Nothing is uploaded. No accounts, analytics, or telemetry. The Android app may contact Google Play only to check for and apply updates (Play In-App Updates) and, when you tap Rate, to show the Google Play rating dialog. Share and Rate open only when you tap them. Terms, the Privacy Policy, and open source licenses are shown in the app. Conversion stays on-device and the WebView has no network access.",
    aboutRefunds: "Refunds go through Google Play’s refund process. For questions or support, use the developer contact options on the app’s Google Play listing."
  };
}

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
