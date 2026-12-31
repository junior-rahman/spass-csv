# Spcc iOS Alignment & Release Plan (`feat/ios-app` → `feat/ios-app-2.0.32`)

**Status:** Draft (uncommitted).  
**Local baseline:** `feat/ios-app` at `0bc616d` (2 local commits ahead of `2.0.31` `main` `00d4a11`, never pushed).  
**Remote `origin/main`:** `d3b262c` (`2.0.32`: SILPIN LLC as provider & copyright holder, Terms v4, `versionCode 50`).

---

## 1. Comparison: `feat/ios-app` (`0bc616d`) vs `origin/main` (`d3b262c`, `2.0.32`)

| Area | `feat/ios-app` (`0bc616d`) | `origin/main` (`d3b262c` / `2.0.32`) | Impact |
| --- | --- | --- | --- |
| Release version / build | `2.0.31` / `49` (`ios/project.yml`, `android/app/build.gradle.kts`) | `2.0.32` / `50` (`android/app/build.gradle.kts`) | Out of sync; `scripts/check-ios.mjs` blocks mismatch |
| Legal entity & copyright | `Developer: Jrrahman01`, `© 2026 Jrrahman01` | `Provider: SILPIN LLC`, `© 2026 SILPIN LLC` (`LICENSE`, `NOTICE`, `README.md`, `TERMS.md`, `PRIVACY.md`, `docs/privacy-policy.md`, `docs/brand/pass-to-csv-brand.md`) | iOS legal sheets & About sheet lag behind `2.0.32` |
| Terms version & date | `TERMS_VERSION = "3"`, `2 December 2026` | `TERMS_VERSION = "4"`, `8 December 2026` | Must re-prompt v3 users and match `2.0.32` clauses |
| Lockfile / CI | `esbuild ^0.28.0` + regenerated `package-lock.json` (`@esbuild/linux-x64@0.28.2`) + `ios` `macos-15` job (never pushed) | `package-lock.json` broken on `ubuntu-latest` CI (run `48152938171` failed on `npm ci`: missing `@esbuild/linux-x64@0.28.2`) | `feat/ios-app` fixes `npm ci`, but `macos-15` has not executed in cloud yet |

**Expected rebase conflict surface (`00d4a11..0bc616d` ∩ `00d4a11..d3b262c`):**
- `web/src/ui/legal.ts` (Terms v4 + `SILPIN LLC` vs added `IOS_*` constants and `legalForStore`)
- `web/src/ui/app.ts` (`Provider: SILPIN LLC` + `about-copyright` vs `legalForStore` and iOS hooks)
- Generated artifacts (`app.js`, `android/app/src/main/assets/app.js`, `samsung-pass-to-csv.html`) — regenerate via `npm run build` rather than hand-merging.

---

## 2. Gap Audit: What the iOS Shell Is Missing

1. **Legal copy & Terms v4 (`SILPIN LLC`):**
   - `IOS_TERMS_MD`, `IOS_PRIVACY_MD`, and `IOS_TERMS_SUMMARY` in `web/src/ui/legal.ts` still state `Developer: Jrrahman01`, `Last updated: 2 December 2026`, `OUR LIABILITY IS LIMITED`, and omit `PROVIDED BY SILPIN LLC` and `agreement between you and SILPIN LLC`.
   - `web/src/ui/app.ts` About sheet on `feat/ios-app` needs the `2.0.32` lines (`Provider: ${DEVELOPER}` and `© 2026 SILPIN LLC` with `data-testid="about-copyright"`).
   - `web/test/ios-platform.test.ts` and `ios/SpccTests/SpccTests.swift` must assert Terms v4 (`TERMS_VERSION === "4"`), `SILPIN LLC`, and zero occurrences of `Jrrahman01`, `d/b/a`, `SilpinTech`, personal names, or emails.
2. **`versionCode` / version sync:**
   - `ios/project.yml` currently specifies `MARKETING_VERSION: "2.0.31"` and `CURRENT_PROJECT_VERSION: "49"`. Must bump to `"2.0.32"` and `"50"` to match `android/app/build.gradle.kts` (`scripts/check-ios.mjs` enforces strict parity).
3. **App Store ID:**
   - `SpccConstants.appStoreID` (`ios/Spcc/Sources/SpccConstants.swift`) is `""` (empty until App Store Connect creates the numeric app ID). Share currently omits the App Store link while empty.
4. **Privacy Manifest (`ios/Spcc/Resources/PrivacyInfo.xcprivacy`):**
   - Currently declares `NSPrivacyAccessedAPITypes` as `<array/>`, while `SpccWebViewController.readFilePayload(from:)` calls `FileManager.default.attributesOfItem(atPath:)` as a fallback. Apple classifies `attributesOfItem(atPath:)` under `NSPrivacyAccessedAPICategoryFileTimestamp` (risking `ITMS-91053` on App Store upload).
   - **Fix:** Either remove `attributesOfItem(atPath:)` (rely on `url.resourceValues(forKeys: [.fileSizeKey]).fileSize` + `data.count`) or declare `NSPrivacyAccessedAPICategoryFileTimestamp` with approved reasons `C617.1` and `3B52.1`. Removing the `attributesOfItem` fallback keeps `NSPrivacyAccessedAPITypes` cleanly empty.
5. **Review fallback links:**
   - `SpccConstants.reviewFallbackURL()` (`https://apps.apple.com/app/id<ID>?action=write-review`) is defined in `SpccConstants.swift` but never invoked in `SpccWebViewController.requestAppRating()`.
   - Also `SKStoreReviewController.requestReview(in:)` is deprecated on iOS 18 in favor of `StoreKit.AppStore.requestReview(in:)` (available iOS 16+). Plan: adopt `AppStore.requestReview(in:)` and wire `reviewFallbackURL()` (only when `appStoreID` is non-empty and the user explicitly taps **Rate Spcc**) while keeping **Share** and **Rate** as the only outbound links.
6. **CI (`macos-15` `xcodebuild test`) status:**
   - **Never run on GitHub Actions yet.** Local `feat/ios-app` (`0bc616d`) could not be pushed because the local `gh` OAuth token lacks the `workflow` scope required to push `.github/workflows/ci.yml`.
   - Meanwhile, `origin/main` (`d3b262c`, run `48152938171`) is failing in the `web` job on `npm ci` (`Missing: @esbuild/linux-x64@0.28.2 from lock file`).
7. **Docs / GitHub Pages hygiene:**
   - Add `ios-cloud-testing.md` (and `ios-plan.md` if later committed) to `docs/_config.yml` `exclude:` so GitHub Pages continues serving only `docs/privacy-policy.md`.

---

## 3. Rebase Plan (New Local Branch `feat/ios-app-2.0.32`)

**Keep `feat/ios-app` (`0bc616d`) completely untouched.** When ready to execute:

1. **Fetch & branch safely:**
   ```powershell
   git fetch origin main
   git checkout -b feat/ios-app-2.0.32 feat/ios-app
   ```
2. **Rebase onto `origin/main` (`d3b262c` / `2.0.32`):**
   ```powershell
   git rebase origin/main
   ```
   - On conflict in `web/src/ui/legal.ts` and `web/src/ui/app.ts`: accept `2.0.32` (`TERMS_VERSION = "4"`, `TERMS_UPDATED = "8 December 2026"`, `DEVELOPER = "SILPIN LLC"`, `Provider: SILPIN LLC`, `© 2026 SILPIN LLC`) and re-apply `IOS_*` constants, `legalForStore`, `pickFile`, `spccBackground`, and `spccOpenFile`.
   - On conflict in generated bundles (`app.js`, `android/app/src/main/assets/app.js`, `samsung-pass-to-csv.html`): do not hand-merge; re-run `npm run build` after resolving `web/src/*`, then `git add` regenerated outputs before `git rebase --continue`.
3. **Apply `2.0.32` iOS parity updates on `feat/ios-app-2.0.32`:**
   - Update `IOS_TERMS_MD`, `IOS_PRIVACY_MD`, and `IOS_TERMS_SUMMARY` in `web/src/ui/legal.ts` to match `2.0.32` (`SILPIN LLC`, `8 December 2026`, `AS IS / NO WARRANTY`, `SILPIN LLC’S LIABILITY IS LIMITED`, `agreement between you and SILPIN LLC`).
   - Update `ios/project.yml` to `MARKETING_VERSION: "2.0.32"` and `CURRENT_PROJECT_VERSION: "50"`.
   - Clean up `PrivacyInfo.xcprivacy` / `attributesOfItem` in `SpccWebViewController.swift`, update `requestAppRating()` (`AppStore.requestReview(in:)` + review fallback once `appStoreID` is set), and add `ios-cloud-testing.md` to `docs/_config.yml` `exclude:`.
   - Update `web/test/ios-platform.test.ts` and `ios/SpccTests/SpccTests.swift` for `TERMS_VERSION = "4"` and `SILPIN LLC`.
4. **Verify locally before any commit or push:**
   - `npm run build`
   - `npm run typecheck`
   - `npm test`
   - `npm run check` (`build: no drift`, `android policy: ok`, `ios policy: ok`)

---

## 4. Standing Spcc Rules (Non-Negotiable Invariants)

- **Outbound links:** No outside links anywhere in the app except **Share** and **Rate** (no `openUrl`, no `<a>` tags in legal sheets, no GitHub links).
- **Identity & privacy copy:** No email address, personal legal name, `Jrrahman01`, `d/b/a`, or `SilpinTech` anywhere in the app (`Provider: SILPIN LLC`, `© 2026 SILPIN LLC` only).
- **CSP & storage:** Strict CSP (`default-src 'none'; style-src 'unsafe-inline'; img-src data:; font-src data:; connect-src 'none'; form-action 'none'; base-uri 'none'; script-src 'self'`) and exact 3 `localStorage` keys (`FORMAT_KEY`, `WALKTHROUGH_KEY`, `TERMS_KEY`) unchanged.
- **Terms gate:** `TERMS_VERSION` stays `"4"` (`Last updated: 8 December 2026`).
- **Clean repo:** No `.apk`, `.aab`, `.ipa`, `.xcarchive`, `.xcodeproj`, or signing keys/credentials committed to git.

---

## 5. What Needs Juel (Human / Account Actions)

1. **GitHub OAuth `workflow` scope (unblocks cloud CI push):**
   - Run `gh auth refresh -h github.com -s workflow && gh auth setup-git` so `.github/workflows/ci.yml` can be pushed.
2. **Apple Developer Program enrollment:**
   - Enroll under **SILPIN LLC** (Organization with D-U-N-S number so seller name & copyright match `SILPIN LLC`), or confirm Individual if preferred.
3. **App Store Connect record:**
   - Register App ID `com.jrrahman.passtocsv` in Certificates, Identifiers & Profiles.
   - Create the **Spcc** app record in App Store Connect and copy its numeric Apple ID into `SpccConstants.appStoreID`.
   - Set pricing/tax/banking, declare **Data Not Collected** in App Privacy, and answer Export Compliance (`ITSAppUsesNonExemptEncryption = false`).
4. **Signing & Provisioning (zero-Mac CI):**
   - Create an App Store Connect API Key (`.p8`, Key ID, Issuer ID), Apple Distribution certificate (`.p12`), and App Store provisioning profile (`.mobileprovision`).
   - Store them only in **GitHub Repository Secrets** (never committed to git or read from local credential files).

---

## 6. Exact Test Commands Run by CI (`.github/workflows/ci.yml`)

### `web` job (`ubuntu-latest`, Node 22)
```bash
npm ci
npm run typecheck
npm test
node scripts/build.mjs --check
node scripts/check-android.mjs
node scripts/check-ios.mjs
```

### `ios` job (`macos-15`, runs after `web` — requires macOS, do not run locally on Windows)
```bash
brew install xcodegen
# working-directory: ios
xcodegen generate
# Select newest available iPhone simulator UDID via `xcrun simctl list devices available -j` -> $SIM_ID
xcrun simctl bootstatus "$SIM_ID" -b
xcodebuild test \
  -project ios/Spcc.xcodeproj \
  -scheme Spcc \
  -destination "platform=iOS Simulator,id=$SIM_ID" \
  -resultBundlePath ios/SpccTests.xcresult \
  CODE_SIGNING_ALLOWED=NO
```
