# iOS Cloud Testing & Zero-Mac Release Guide

Spcc for iOS shares 100% of the offline TypeScript core (`web/src`) inside a hardened Swift/SwiftUI `WKWebView` shell (`ios/`). You do not need a Mac to build or test it.

## 1. Automated Cloud Testing (GitHub Actions `macos-15`)

Every push and pull request triggers `.github/workflows/ci.yml`:

1. **`web` job (`ubuntu-latest`)**
   - `npm run typecheck` (`tsc --noEmit`)
   - `npm test` (Vitest suite including `web/test/ios-platform.test.ts`)
   - `node scripts/build.mjs --check` (verifies `ios/Spcc/Resources/WebBundle/` matches `web/src`)
   - `node scripts/check-android.mjs` & `node scripts/check-ios.mjs` (static security & store-policy checks)
2. **`ios` job (`macos-15`)**
   - Generates `ios/Spcc.xcodeproj` from `ios/project.yml` via XcodeGen.
   - Picks an available iPhone simulator via `xcrun simctl`.
   - Runs `xcodebuild test` on `SpccTests` (`CODE_SIGNING_ALLOWED=NO`), verifying:
     - CSV filename sanitization (`spcc-*.csv`)
     - Offline navigation allowlist (`spcc://app` only)
     - Temp export file protection (`FileProtectionType.complete`) and cleanup
     - Real iOS `WKWebView` boot (`window.isSecureContext === true`), live WebCrypto PBKDF2 + AES-CBC-256 round-trip, and App Store legal copy.
   - Uploads `ios/SpccTests.xcresult` as a build artifact.

## 2. Zero-Mac TestFlight & App Store Uploads (When Ready to Ship)

To archive and upload signed `.ipa` builds to TestFlight / App Store Connect from GitHub Actions:

1. **Apple Developer Program & App Store Connect:**
   - Enroll at developer.apple.com and register the App ID `com.jrrahman.passtocsv` (`Certificates, Identifiers & Profiles`).
   - Create the **Spcc** app record in App Store Connect and copy its numeric Apple ID into `SpccConstants.appStoreID` in `ios/Spcc/Sources/SpccConstants.swift` so Share and Review fallback link directly to the App Store listing.
   - In App Store Connect **App Privacy**, declare **Data Not Collected** (matching `ios/Spcc/Resources/PrivacyInfo.xcprivacy`).
   - In **Export Compliance**, confirm the app uses standard OS/WebKit cryptography solely for user file decryption/protection (matching `ITSAppUsesNonExemptEncryption = false` in `ios/Spcc/Info.plist`, or provide the App Store Connect self-classification record if requested).

2. **GitHub Secrets (Never Commit Certificates or Keys):**
   - Generate an **App Store Connect API Key** (`.p8`) + Key ID + Issuer ID.
   - Generate an Apple Distribution certificate (`.p12`) + App Store provisioning profile (`.mobileprovision`) using Xcode/OpenSSL or Fastlane `match`.
   - Store them only in **GitHub Repository Secrets** (`ASC_KEY_ID`, `ASC_ISSUER_ID`, `ASC_KEY_P8_BASE64`, `DIST_CERT_P12_BASE64`, `DIST_CERT_PASSWORD`, `PROVISIONING_PROFILE_BASE64`, `APPLE_TEAM_ID`).
   - Add a `release-ios` workflow using `workflow_dispatch` that imports the `.p12` into a temporary runner keychain, runs `xcodebuild archive` + `xcodebuild -exportArchive`, and uploads via `xcrun altool` / `xcrun notarytool` or Fastlane `pilot`.
