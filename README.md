# Spcc

<img src="docs/play/art/icon-512.png" width="96" alt="Spcc icon">

**Spass to CSV Converter.** Convert a Samsung Pass `.spass` export into a CSV for 1Password, Google Password Manager, Apple Passwords, Bitwarden, or any other password manager. Everything happens on your phone. Nothing is uploaded. No accounts, analytics, or telemetry.

Samsung, Samsung Pass, and related marks are trademarks of Samsung Electronics Co., Ltd. Spcc is an independent app and is not affiliated with, endorsed by, or sponsored by Samsung.

1Password, Google, Apple and Bitwarden names are trademarks of their owners; mentioned only to describe compatibility; no affiliation or endorsement.


## Get it

- **Android app:** [Google Play](https://play.google.com/store/apps/details?id=com.jrrahman.passtocsv) — **$2.99 one-time**, yours for life, no subscription, no ads, no in-app purchases. Installed from Play, the app shows Play's in-app update prompt (Play downloads and installs). Where the law asks for it, the app also asks Google Play once for the age group and does not store it. The app contacts Google Play only for updates, this check, and the rating dialog. Conversion stays on-device; the WebView has no network.
- **Developers:** this repository is the full source code under the [MIT License](LICENSE). Build it yourself (see **Develop**). No prebuilt APK/AAB files are published here.

## Screenshots

<img src="docs/play/art/phone-01-overview.png" width="180"> <img src="docs/play/art/phone-02-password.png" width="180"> <img src="docs/play/art/phone-03-destination.png" width="180"> <img src="docs/play/art/phone-04-edit.png" width="180"> <img src="docs/play/art/phone-05-other-warning.png" width="180">

## Use it

1. In Samsung Wallet (or Samsung Pass): All → Samsung Pass → menu (⋮) → Settings → Import and export Samsung Pass data → Export data to phone. Pick what to export, set an export password, and save the `.spass` file. (Menu names can differ a little between One UI versions.)
2. Open Spcc and choose the file. If it isn't a `.spass` export (a photo, a document, a damaged or incomplete export, or a file over 64 MB), the app says so right away, before asking for a password.
3. Type the **export** password (not your Samsung account password) and tap **Unlock**.
4. Tap **Save for** and pick 1Password, Google Password Manager, Apple Passwords, Bitwarden, or Other (a generic `spcc-other.csv`).
5. The vault shows how many logins are ready and across how many places — not the full list up front.
   - **Needs a look** — tap to add a missing title, username, or website. The app never guesses websites, and it never overwrites a real website from your export.
     For **Google Password Manager**, a login with no website or with a note over 1,000 characters (fewer for non-Latin text; a one-time code counts) is flagged too: Google skips those rows when it imports and lists them as not imported. An app login whose export already carries an Android app link in the form Chrome accepts (`android://<hash>@<package>/`) is written with that link, so Google imports it as an app login instead of skipping it.
     For **Apple Passwords**, the warning notes that Apple may skip a login with no website or username; for **1Password**, that it may not import one with no title or username; for **Bitwarden**, that it names a login with no title “--”.
     **Usernames** are optional for Google Password Manager and Bitwarden (both import a blank username), so password-only logins are not flagged there; 1Password and Apple flag them.
   - **Browse logins** — search and edit ready logins, grouped by website. Deleting a login from Edit brings you back to the list you came from, with your search kept.
   - If two logins share the same website (or app) **and** the same username, the overview shows one **Possible merges** line. Tap it to see each suggestion, pick which fields to keep, and Merge (with undo). Passwords that differ only by leading or trailing spaces are shown as a choice ("spaces differ"), not as the same. Tap **Show** next to Password to see both passwords before you choose (spaces at either end are shown in quotes). Not the same login? Tap **Dismiss** in the list or the preview to hide that suggestion for this session (with undo). Dismissing never deletes anything.
   - Addresses, cards, and notes open from tiles. You can preview them, save a separate CSV, or delete an item (with undo). Bitwarden notes stay in the main file.
6. Tap **Save CSV** and confirm. A step-by-step guide for your password manager appears — follow it to import.
   - **Other** saves `spcc-other.csv` (on Android too). If no logins are left, Save CSV says so instead of writing an empty file. Default filenames are `spcc-<target>.csv` (for example `spcc-1password.csv`, `spcc-google.csv`, `spcc-cards.csv`).
   - Flagged logins never block saving (2.0.28). For every destination, Save CSV first lists them with three choices: **Review one by one** (or **Fix it** for one login), **Save anyway** (everything is written as-is; missing titles, usernames, and websites are empty CSV cells — never placeholders like `no url`), or **Delete all flagged** (removes just those logins and goes straight to the Save confirm; **Undo** on the snackbar puts them back in place).
7. **Delete the CSV** and the `.spass` file after importing. The CSV holds your passwords in plain text.

To start over with a different export, tap **Change file**. In the unlocked vault it first asks **Leave and clear?** (**Stay** or **Change file**). Leaving the app also clears unlocked data from memory.

- On first launch the app asks you to agree to the [Terms of Use](TERMS.md) before the walkthrough. A later terms change can ask again. SILPIN LLC provides and operates Spcc. [Privacy Policy](PRIVACY.md); [open source licenses](LICENSES.md).
- **Menu (⋮)** on the home, password, and vault screens: **How it works** (the short walkthrough that also appears once on first launch), **Share Spcc** (Android share sheet with the Google Play link; on the web, the Web Share API or a copied link), **Rate Spcc** (Google Play In-App Review; if Play shows nothing, the Play listing opens instead — on the web, **Rate on Google Play** links the listing), and **About & privacy**. Share and Rate are the only links the app opens, and only when you tap them; the unlocked vault is kept while you're in the share sheet or Play.
- **Back** (Android button/gesture, or Esc on the web page) closes the open sheet first and steps back from an edit to the list you came from. From the unlocked vault, Android Back asks **Leave and clear?** (**Stay** or **Leave**) before it clears the vault and leaves.
- Websites are read as written: `www.amazon.com`, `mail.google.com`, international domains like `münchen.de`, `localhost:8080`, IP addresses like `192.168.1.1:8080`, and `android://…@com.example.app` app links all map correctly. If you type something in **Website** that isn't a website, Edit says so instead of clearing it.
- CSV safety: usernames and passwords are written exactly as exported (a `+44…` phone-number username stays as-is; a password's leading or trailing spaces are kept, and such cells are quoted so importers don't trim them). Other text cells that start with `=`, `+`, `-`, `@`, tab, or CR get a leading `'` so spreadsheets don't run them as formulas.

## Develop

```bash
npm ci
npm test          # vitest: crypto round-trip, parser, golden CSVs, UI
npm run build     # writes index.html, app.js, samsung-pass-to-csv.html, android/app/src/main/assets/
npm run check     # fails if generated files drift or Android policy is violated
gradle -p android ageCheckTest      # age check against Google's fake Play; needs JDK 17 + Android SDK 36
gradle -p android assembleRelease   # signed APK; needs JDK 17 + Android SDK 36 and android/keystore.properties
gradle -p android bundleRelease     # signed Play AAB (same signing setup)
```

Toolchain: JDK 17, Gradle 8.13, Android Gradle Plugin 8.11.1, Kotlin 2.0.21, compileSdk/targetSdk 36, minSdk 29. AndroidX: activity 1.13.0, webkit 1.18.0, fragment 1.9.1; Google Play: app-update 2.1.0, review 2.0.2, age-signals 0.0.6 (declared explicitly so Play's app-update library no longer pulls fragment 1.0.0). The Android app draws edge-to-edge without deprecated window APIs (2.0.26): Android 15+ by the platform (target 36), Android 11–14 via `Window.setDecorFitsSystemWindows(false)`, and Android 10 keeps the system-fitted layout with charcoal bars from the theme; when edge-to-edge, the WebView is padded for system bars, display cutouts, and the keyboard. It no longer calls androidx.activity `enableEdgeToEdge()`, whose backports use `Window.setStatusBarColor` / `setNavigationBarColor` and cutout-mode flags that Play flags as deprecated. The WebView asks the keyboard not to learn from anything typed (IME_FLAG_NO_PERSONALIZED_LEARNING); username, website and password fields turn off auto-capitalisation and autocorrect. Android Autofill is off on the WebView, its container, and the window decor (IMPORTANT_FOR_AUTOFILL_NO_EXCLUDE_DESCENDANTS), and username, website, password, notes, and export-password fields use autocomplete="off" (never "new-password") plus data-1p-ignore / data-lpignore, so Google or Samsung Pass autofill will not offer to save or fill while you edit. The export password also cannot be filled from a password manager. If the WebView renderer crashes or is killed for memory, the activity recreates itself at the home screen (the unlocked vault died with the renderer) instead of crashing.

Sources live in `web/src` (TypeScript) and `android/` (Kotlin). Never edit the generated root files by hand.

The launcher icon is an adaptive vector (`android/app/src/main/res/mipmap-anydpi/ic_launcher.xml`): brass P-ring foreground (`drawable/ic_launcher_foreground.xml`), Ember Charcoal `#181716` background, and a monochrome layer for themed icons. Play listing art lives in `docs/play/art/` (see `docs/play/listing.md`).

Build output (`*.apk`, `*.aab`, `dist/`) is gitignored. Signing keys stay local in `android/keystore.properties` (also gitignored).

## License

[MIT](LICENSE) © 2026 SILPIN LLC. The Play Store build is the paid, signed distribution; the source is free to read, build, and modify.
