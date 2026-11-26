# 2.0.27

Closed-test Testers Community suggestions (relayed by Play Console). No bugs, crashes, or ANRs were reported.
Tests: `web/test/menu-2027.test.ts`; Android policy rules in `scripts/check-android.mjs`.

- **Menu (⋮).** The existing header button (home, password, vault) now opens a small menu instead of going straight to
  About: **How it works**, **Share Spcc**, **Rate Spcc**, **About & privacy**. The staged flow is unchanged (no Clear button,
  no privacy strip on home). Back from About returns to the menu.
- **1 · Share.** Android: `ACTION_SEND` text via the system chooser. Text and link are constants in `MainActivity`; the
  page only posts `{type:"share"}`. Web: Web Share API (title, text, listing URL); if unavailable or refused, the link is
  copied ("Link copied"); if that fails too, the snackbar shows the link. Cancelling the share sheet shows nothing.
- **2 · Rate.** Android: Google Play In-App Review (`com.google.android.play:review:2.0.2`). Play shows nothing when the
  review quota is used, the user already reviewed, or the app wasn't installed from Play, and the API never says which: if
  Play never covered the activity (no `onPause` during the flow), or the request fails, `market://details?id=com.jrrahman.passtocsv`
  opens, else the https listing. Web: **Rate on Google Play** opens the listing in a new tab (`noopener,noreferrer`).
  Android WebViews without the message bridge show neither Share nor Rate.
- **3 · Walkthrough.** Three skippable cards (Export from Samsung Pass · Set an export password · Convert it here), shown once
  on first launch (`passtocsv.walkthrough-seen` in localStorage; blocked storage counts as seen), re-openable from
  **How it works**. Back steps back a card, then closes. Samsung wording from public sources (Samsung/EE/FileInfo help pages,
  2024–2026): Samsung Wallet (or Samsung Pass) › All › Samsung Pass › ⋮ › Settings › Import and export Samsung Pass data ›
  Export data to phone; hedged "Menu names can differ a little between One UI versions" and "usually in My Files, e.g.
  Download or Documents". README step 1 now uses the same path.
- **Vault kept during Share / Rate.** Like the save picker, the share sheet or Play screen hiding the page no longer wipes the
  unlocked vault. The hold ends when the page is visible again, or after 15 s if nothing opened; leaving the app afterwards
  wipes as before.
- **4 · Store listing.** Longer description proposed in `docs/store-listing-2.0.27.md` (77-char short, ~2.9k-char full). Not applied.
- **Privacy.** PRIVACY and About & privacy: Google Play is also contacted for the rating dialog when you tap Rate; Share/Rate are the
  only links, user-initiated; a second local setting (walkthrough seen). WebView stays offline (asset loader + host gate unchanged).
- Unchanged: autofill off (2.0.24), edge-to-edge without deprecated APIs (2.0.26), FLAG_SECURE, CSP.
- versionCode 45, versionName 2.0.27. Lint: 0 errors, 0 warnings.
