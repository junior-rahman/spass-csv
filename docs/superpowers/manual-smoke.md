# Manual smoke — Spcc 2.0

Run in Chrome (web, light + dark via DevTools Rendering) and on an Android 10+ device (APK, system dark mode on and off).

Synthetic export: generate `/tmp/sample.spass` with `encryptSpass(samplePlaintext(), "correct horse battery")` from `web/src/lib/index.ts`. Never commit it.

## Flow
- [ ] Rail shows `1 · File` active; Convert disabled until a file and password are entered.
- [ ] Wrong password → red text under the password field mentioning "not your Samsung account password".
- [ ] Non-.spass file (a PNG) → format error under the file card.
- [ ] Correct password (`/tmp/sample.spass`, `correct horse battery`) → results expand in place; rail on `2 · Unlock`; counts 3 · 1 · 1 · 1; **no file written**.
- [ ] "Chase Bank Card" shows an amber blank website field; nothing like `chasebank.com` anywhere.
- [ ] Search "bank" filters to 2 logins; reveal/hide toggles one password.
- [ ] Switch chip to Apple → Save CSV → sheet warns plaintext; rail on `3 · Save`; Cancel writes nothing.
- [ ] Confirm → `spcc-apple.csv` saved (APK: system "Save to" picker); snackbar; delete-after-import reminder visible.
- [ ] Open the CSV in Sheets: the `=HYPERLINK` note shows as text starting with `'`.
- [ ] Import each of the four CSVs into 1Password, Google, Apple, Bitwarden test vaults — titles, URLs, usernames, passwords, OTP land correctly.
- [ ] Clear → confirm → file name, password field, and results gone.
- [ ] Unlock, press Home, return → results gone (APK). Recents thumbnail is blank; screenshot blocked (FLAG_SECURE).
- [ ] Reopen app → last chip (Apple) still selected.

## Themes (Warm Grove)
- [ ] Light: white cards, solid Grove `#3F4F3A` Convert, no glow.
- [ ] Dark: forest gradient background, glass cards, lock glow, Olive→Grove gradient Convert/Save CTA; status bar dark.
- [ ] No theme toggle anywhere.

## Offline / security
- [ ] Airplane mode: everything above still works.
- [ ] `aapt2 dump permissions` shows no INTERNET / REQUEST_INSTALL_PACKAGES.
- [ ] `adb shell bmgr backupnow com.jrrahman.passtocsv` backs up nothing.
- [ ] Real export (owner's device only): unlocks; password never typed into logs or chat.

## Play screenshots (light + dark)
- [ ] Idle console (File), unlocked with counts (Unlock), save confirm sheet (Save).

## 2.0.19 audit checks (APK)
- [ ] Status bar, navigation bar, and cutout never cover content; the keyboard never covers the password field or edit inputs.
- [ ] Back closes an open sheet; back from Edit returns to the list; back on the password screen returns home; back from the vault asks "Leave and clear?" (see 2.0.20).
- [ ] Fold/unfold or resize in split-screen while unlocked → vault still shown (no reload).
- [ ] Cancel or fail a save (e.g. full storage) → no empty CSV left behind.
- [ ] 360 dp wide: overview tiles, merge sheet close button, and long notes all stay on screen.

## 2.0.20 checks (APK)
- [ ] Pick a photo / PDF / .zip → home stays, Ember caution callout explains it isn't a .spass. Pick a truncated `.spass` → "isn't a valid Samsung Pass export". Pick the real export → password screen.
- [ ] Vault, no sheet open, press Back → "Leave and clear?" sheet. Stay (or Back again) keeps the vault. Leave → app closes / goes to background; reopening shows home.
- [ ] Possible merges list: Dismiss on a row hides it, snackbar "Dismissed …" with Undo; the overview line count drops and disappears at zero. Merge preview: "Not the same login · Dismiss" does the same. Change file forgets dismissals.
- [ ] Play Console → App bundle explorer → dependencies list androidx.fragment 1.9.1 (no 1.0.0 warning).

## 2.0.21 checks (APK)
- [ ] Other → Save CSV: the system picker suggests `spcc-other.csv` (not `samsung-pass.csv`).
- [ ] Save CSV, wait over a minute in the "Save to" picker, then save: import guide + delete reminder appear (no "Couldn't save").
- [ ] Android 10 device: keyboard never covers the password field or Edit inputs (adjustResize).
- [ ] Edit → Website "my bank" → Save changes: red "That isn't a website…" under Website; nothing erased. `münchen.de` saves.
- [ ] Other → Save CSV → Delete all → Undo on the snackbar: Save confirm closes; tapping Save CSV again warns about the restored logins.
- [ ] Delete every login → Save CSV: "No logins to save." and no file.
- [ ] TalkBack / keyboard with a sheet open: focus never reaches the page behind it.
- [ ] Android 16 (API 36) gesture Back: predictive back still closes sheets and shows "Leave and clear?" from the vault.

## 2.0.22 checks (APK)
- [ ] Edit a login whose note has several lines → change the username → Save changes → Save CSV: the note keeps its line breaks in the CSV.
- [ ] Notes field in Edit grows to three lines; the keyboard's Enter adds a new line.
- [ ] Renderer kill: vault open → `adb shell am kill` is not enough; on a debug build run `adb shell dumpsys activity` to find the WebView sandboxed renderer and `adb shell kill <pid>` (root/emulator). App reloads to home instead of closing with "Spcc keeps stopping".
- [ ] Launcher icon (adaptive + themed) still shows after the `mipmap-anydpi` folder rename.
- [ ] Apple guide reads Settings → Apps → Safari → Import; 1Password guide reads your name → Import data → CSV File.

## 2.0.23 checks (APK)
- [ ] App logins saved by Samsung Pass without a title (e.g. Netflix app) show the app name, not `com.netflix.mediaclient`.
- [ ] Edit → Username on Gboard / Samsung Keyboard: first letter stays lowercase; no autocorrect.
- [ ] Type a made-up username in Edit, save, then type its first letters in another app: the keyboard does not suggest it (no personalised learning).

## 2.0.24 checks (APK)
- [ ] Edit a login (username / website / password / notes): Google or Samsung Pass autofill does not offer to save or fill.
- [ ] Export-password step: a password manager does not offer to autofill the export password (accepted trade-off).
- [ ] Username still types lowercase with no autocorrect; keyboard still does not learn typed secrets.

## 2.0.25 checks (APK)
- [ ] Export password: long-press → Paste works; the keyboard's clipboard chip pastes; Show password reveals it (autofill off must not block paste).
- [ ] Browse → search with Gboard and Samsung Keyboard: letters never double or jump while typing (the list re-renders per keystroke).
- [ ] Google selected, a login with no website: "Needs a look" says Google can't import it; Save anyway → import in Chrome → Chrome lists that login as not imported.
- [ ] Google selected, a login whose note is over 1,000 characters: flagged "Note too long"; Review focuses Notes; shorten → it imports in Chrome.
- [ ] Merge A+B → open the merged login in Browse → tap Undo on the snackbar: Edit closes and both original logins are back.
- [ ] Edit → password eye icon: crossed-out eye while hidden, open eye while shown (same as the export password field).

## 2.0.26 checks (APK)
- [ ] Android 15/16 (gesture and 3-button nav): app draws under transparent bars; no grey scrim behind the 3 buttons; content never under the status bar, cutout or keyboard.
- [ ] Android 11–14: charcoal status bar; content starts below it; keyboard never covers Edit inputs.
- [ ] Android 10: charcoal status bar, black navigation bar; keyboard never covers inputs (adjustResize, system-fitted layout).
- [ ] Vault → Change file → "Leave and clear?" → Stay keeps the vault; Change file goes to the home screen (app stays open).
- [ ] Merge → Show next to Password reveals both passwords; Hide masks them; reopening Merge starts hidden.
- [ ] Browse → search "am" → open a login → Delete → back in Browse with "am" still in the search.
- [ ] Google with a password-only login (no username): not flagged; Chrome imports it with an empty username.
- [ ] Google with an unmapped app login from a real export: if its link is `android://<hash>@<package>/`, Chrome imports it as an app login (Play Console handoff note: verify on a real export).

## 2.0.27 checks (APK)
- [ ] Fresh install: "How it works" walkthrough shows once (1 of 3 → 3 of 3, Skip, Back, Get started); relaunch: not shown again.
- [ ] Menu (⋮) → How it works re-opens it; Android Back steps back a card, then closes.
- [ ] Menu → Share Spcc: Android share sheet with the text and https://play.google.com/store/apps/details?id=com.jrrahman.passtocsv. From the vault, cancel the share sheet → vault still unlocked.
- [ ] Menu → Rate Spcc (installed from Play, internal/closed track): Play review card appears, or (quota used / sideloaded) the Play Store listing opens. Never nothing.
- [ ] Device without Play Store: Rate opens the https listing in a browser.
- [ ] After Share/Rate return, leaving the app still clears the vault.
- [ ] Autofill still off and edge-to-edge unchanged (2.0.24 / 2.0.26 checks).

## 2.0.28 checks (APK)
- [ ] Each destination (1Password, Google, Apple, Bitwarden, Other) with flagged logins: Save CSV → sheet shows Review one by one, Save anyway, Delete all flagged (pink outline), Cancel (text). No Clear button.
- [ ] Save anyway → Save → the CSV has every login; missing title/username/website cells are empty (no "no url", "no title", "no username").
- [ ] Google: sheet says Google can't import a login without a website; Chrome's import lists those as not imported.
- [ ] Delete all flagged → Save confirm opens at once; Save → CSV has only the ready logins.
- [ ] Delete all flagged → Undo: Save confirm closes; Needs a look count is back; Save anyway → each login appears once.
- [ ] Delete all flagged → Cancel → edit a remaining login → Undo: the edit is kept and the flagged logins are back.
- [ ] Review one by one → list → fix a login → back to the list; fixing all lets Save go straight to the confirm.

## 2.0.29 checks (APK)
- [ ] Fresh install: Terms of Use screen first (Last updated, short summary, Full Terms, Privacy Policy, only “Agree and continue”). Back does not skip it.
- [ ] Agree and continue → walkthrough (if first run), then home. Relaunch: no terms screen.
- [ ] Menu → About & privacy: own-file line, refunds via Google Play and support via the Play listing, exact Samsung trademark paragraph, compatibility trademark line, links to Terms, Privacy Policy, and Open source licenses.
- [ ] Open source licenses lists MIT for Spcc, Apache 2.0 for AndroidX Activity / WebKit / Fragment and Play app-update / review, and Outfit (SIL OFL). No extra network.
- [ ] Save CSV suggests spcc-1password.csv (or the chosen target); cards/notes/addresses use spcc-cards.csv, spcc-notes.csv, spcc-addresses.csv; Other uses spcc-other.csv.
- [ ] Change file / Leave still clears the vault; settings (format, walkthrough, terms) are kept.

## 2.0.30 checks (APK)
- [ ] Update from 2.0.29: Terms screen appears again (version 2). Agree and continue, then home (walkthrough already seen).
- [ ] Fresh install: Terms first; Full Terms and Privacy Policy open as in-app sheets (no browser, no GitHub URL, no email). Agree → walkthrough → home.
- [ ] About: developer Jrrahman01; refunds and support point to the Google Play listing; no email; Terms, Privacy, and licenses open in-app with the full text.
- [ ] Menu still has Share Spcc and Rate Spcc only as the ways to leave the app (share sheet / Play).
- [ ] No GitHub or mailto link appears anywhere in the UI.

## 2.0.31 checks (APK)
- [ ] Update from 2.0.30: Terms screen appears again (version 3). Summary mentions keeping the .spass file until the import is confirmed. Agree and continue, then home (walkthrough already seen).
- [ ] Fresh install: Terms first; Full Terms shows AS IS / NO WARRANTY and LIABILITY in bold capitals, plus conversion/import, changes, age, acceptance, and other terms. Privacy Policy is unchanged. Agree → walkthrough → home.

## 2.0.32 checks (APK)
- [ ] Update from 2.0.31: Terms screen appears again (version 4). Last updated 8 December 2026.
- [ ] Full Terms and Privacy Policy name SILPIN LLC as the provider. AS IS says provided by SILPIN LLC. Liability says SILPIN LLC’s liability. Agreement is between you and SILPIN LLC.
- [ ] About: Provider: SILPIN LLC and © 2026 SILPIN LLC. No email.
