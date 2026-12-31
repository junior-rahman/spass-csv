// Static policy checks on the iOS project. Runs without Xcode/macOS.
import { readFileSync, existsSync, readdirSync } from "node:fs";
import { join } from "node:path";

const fail = [];

const requiredFiles = [
  "ios/project.yml",
  "ios/Spcc/Info.plist",
  "ios/Spcc/Resources/PrivacyInfo.xcprivacy",
  "ios/Spcc/Resources/WebBundle/index.html",
  "ios/Spcc/Resources/WebBundle/app.js",
  "ios/Spcc/Resources/Assets.xcassets/AppIcon.appiconset/AppIcon-1024.png"
];

for (const file of requiredFiles) {
  if (!existsSync(file)) fail.push(`missing required iOS file: ${file}`);
}

if (fail.length === 0) {
  const projectYml = readFileSync("ios/project.yml", "utf8");
  const plist = readFileSync("ios/Spcc/Info.plist", "utf8");
  const privacy = readFileSync("ios/Spcc/Resources/PrivacyInfo.xcprivacy", "utf8");
  const gradle = readFileSync("android/app/build.gradle.kts", "utf8");

  const swiftDir = "ios/Spcc/Sources";
  const swiftFiles = readdirSync(swiftDir)
    .filter((n) => n.endsWith(".swift"))
    .map((n) => ({ name: n, text: readFileSync(join(swiftDir, n), "utf8") }));
  const allSwift = swiftFiles.map((f) => f.text).join("\n");

  // Info.plist checks
  if (!/<key>NSAllowsArbitraryLoads<\/key>\s*<false\/>/.test(plist)) {
    fail.push("Info.plist must set NSAllowsArbitraryLoads to false");
  }
  if (!plist.includes("com.samsung.spass")) {
    fail.push("Info.plist must declare com.samsung.spass document type");
  }
  if (!/<key>LSSupportsOpeningDocumentsInPlace<\/key>\s*<false\/>/.test(plist)) {
    fail.push("Info.plist must set LSSupportsOpeningDocumentsInPlace to false");
  }

  // Privacy manifest checks
  if (!/<key>NSPrivacyTracking<\/key>\s*<false\/>/.test(privacy)) {
    fail.push("PrivacyInfo.xcprivacy must set NSPrivacyTracking to false");
  }
  if (!/<key>NSPrivacyCollectedDataTypes<\/key>\s*<array\/>/.test(privacy)) {
    fail.push("PrivacyInfo.xcprivacy must keep NSPrivacyCollectedDataTypes empty");
  }

  // Required Swift hardening & native hooks
  const requiredSwift = [
    "WKURLSchemeHandler",
    "WKScriptMessageHandlerWithReply",
    "webViewWebContentProcessDidTerminate",
    "completeFileProtection",
    "isInspectable = false",
    "securityOrigin",
    "isMainFrame",
    "AppStore.requestReview",
    "reviewFallbackURL",
    "UIActivityViewController"
  ];
  for (const token of requiredSwift) {
    if (!allSwift.includes(token)) fail.push(`iOS Swift sources missing required token: ${token}`);
  }

  // Banned network/store leakage in Swift sources
  const bannedPatterns = [
    ["URLSession", /\bURLSession\b/],
    ["CFNetwork", /\bCFNetwork\b/],
    ["SFSafariViewController", /\bSFSafariViewController\b/],
    ["deprecated SKStoreReviewController", /\bSKStoreReviewController\b/],
    ["FileManager attributesOfItem", /\battributesOfItem\b/],
    ["legacy developer name", /Jrrahman01|SilpinTech/i],
    ["remote baseURL loadHTMLString", /loadHTMLString\s*\([^)]*baseURL:\s*URL\s*\(\s*string:\s*"https?:/],
    ["Google Play reference", /Google Play/],
    ["Play Store URL", /play\.google\.com/],
    ["mailto link", /mail\x74o:/i],
    ["GitHub URL", /git\x68ub\.com/i],
    ["personal email", new RegExp(["jrrah" + "man01", "gmail.com"].join("@"))],
    ["personal email", new RegExp(["juelhos" + "sainnn", "gmail.com"].join("@"))]
  ];
  for (const [label, re] of bannedPatterns) {
    if (re.test(allSwift)) fail.push(`iOS Swift sources must not contain ${label}`);
  }

  // Safe CSV filename regex must accept every filename produced by the web bundle
  const constants = readFileSync("ios/Spcc/Sources/SpccConstants.swift", "utf8");
  const safe = constants.match(/safeNamePattern\s*=\s*"(.+)"/)?.[1]?.replace(/\\\\/g, "\\");
  const formats = readFileSync("web/src/lib/formats.ts", "utf8");
  const app = readFileSync("web/src/ui/app.ts", "utf8");
  const names = [...formats.matchAll(/fileName: "([^"]+)"/g), ...app.matchAll(/fileName = "([^"]+)"/g)].map((m) => m[1]);
  if (!safe || names.length < 8) {
    fail.push("could not read safeNamePattern or the page's CSV file names");
  } else {
    const re = new RegExp(safe);
    for (const n of names) {
      if (!re.test(n)) fail.push(`safeNamePattern rejects ${n}; iOS would save it under another name`);
    }
  }

  // Version parity with Android
  const iosVer = projectYml.match(/MARKETING_VERSION:\s*"([^"]+)"/)?.[1];
  const iosBuild = projectYml.match(/CURRENT_PROJECT_VERSION:\s*"([^"]+)"/)?.[1];
  const androidVer = gradle.match(/versionName\s*=\s*"([^"]+)"/)?.[1];
  const androidBuild = gradle.match(/versionCode\s*=\s*(\d+)/)?.[1];
  if (!iosVer || iosVer !== androidVer) {
    fail.push(`version mismatch: iOS MARKETING_VERSION (${iosVer}) != Android versionName (${androidVer})`);
  }
  if (!iosBuild || iosBuild !== androidBuild) {
    fail.push(`build mismatch: iOS CURRENT_PROJECT_VERSION (${iosBuild}) != Android versionCode (${androidBuild})`);
  }
  if (!projectYml.includes("PRODUCT_BUNDLE_IDENTIFIER: com.jrrahman.passtocsv")) {
    fail.push("iOS PRODUCT_BUNDLE_IDENTIFIER must match com.jrrahman.passtocsv");
  }

  // Enforce SILPIN LLC provider/agreement wording in iOS first-run summary
  const legal = readFileSync("web/src/ui/legal.ts", "utf8");
  const iosSummary = legal.match(/export const IOS_TERMS_SUMMARY[^=]*=\s*\[([\s\S]*?)\];/)?.[1] ?? "";
  if (!iosSummary.includes("SILPIN LLC")) {
    fail.push("IOS_TERMS_SUMMARY in web/src/ui/legal.ts must name SILPIN LLC");
  }
  if (/Jrrahman01|SilpinTech|Google Play/i.test(iosSummary)) {
    fail.push("IOS_TERMS_SUMMARY must not reference Jrrahman01, SilpinTech, or Google Play");
  }
}

if (fail.length) {
  console.error(`ios policy check failed:\n  ${fail.join("\n  ")}`);
  process.exit(1);
}
console.log("ios policy: ok");
