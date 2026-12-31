import XCTest
import WebKit
@testable import Spcc

final class SpccTests: XCTestCase {
    func testSafeNameGate() {
        let valid = [
            "spcc-1password.csv",
            "spcc-google.csv",
            "spcc-apple.csv",
            "spcc-bitwarden.csv",
            "spcc-other.csv",
            "spcc-cards.csv",
            "spcc-notes.csv",
            "spcc-addresses.csv"
        ]
        for name in valid {
            XCTAssertEqual(SpccConstants.sanitizeFileName(name), name)
        }

        let invalid = [
            nil,
            "",
            "../etc/passwd",
            "bad.txt",
            "SPCC-apple.csv",
            "spcc-apple.csv.exe",
            "other.csv"
        ]
        for name in invalid {
            XCTAssertEqual(SpccConstants.sanitizeFileName(name), "spcc-other.csv")
        }
    }

    func testNavigationGate() {
        XCTAssertTrue(SpccConstants.isAllowedNavigationURL(URL(string: "spcc://app/index.html")))
        XCTAssertTrue(SpccConstants.isAllowedNavigationURL(URL(string: "spcc://app/app.js")))

        let blocked = [
            "https://example.com/",
            "http://127.0.0.1:8080/",
            "file:///etc/passwd",
            "spcc://evil/index.html",
            "javascript:alert(1)",
            "about:blank"
        ]
        for raw in blocked {
            XCTAssertFalse(SpccConstants.isAllowedNavigationURL(URL(string: raw)), "Should block \(raw)")
        }
    }

    func testAllowedAssetPath() {
        XCTAssertEqual(SpccConstants.allowedAssetPath(URL(string: "spcc://app/index.html")!)?.resource, "index")
        XCTAssertEqual(SpccConstants.allowedAssetPath(URL(string: "spcc://app/app.js")!)?.resource, "app")
        XCTAssertNil(SpccConstants.allowedAssetPath(URL(string: "spcc://app/../Info.plist")!))
        XCTAssertNil(SpccConstants.allowedAssetPath(URL(string: "spcc://app/other.js")!))
        XCTAssertNil(SpccConstants.allowedAssetPath(URL(string: "spcc://app/")!))
    }

    func testExportTempFileLifecycle() throws {
        let exporter = ExportTempFile()
        let url = try exporter.write(csv: "title,url,username,password\nTest,example.com,u,p\n", fileName: "spcc-apple.csv")
        XCTAssertTrue(FileManager.default.fileExists(atPath: url.path))
        XCTAssertEqual(url.lastPathComponent, "spcc-apple.csv")

        let attrs = try FileManager.default.attributesOfItem(atPath: url.path)
        XCTAssertEqual(attrs[.protectionKey] as? FileProtectionType, .complete)

        exporter.cleanup()
        XCTAssertFalse(FileManager.default.fileExists(atPath: url.path))
        XCTAssertNil(exporter.fileURL)
    }

    func testAppStoreIDDefaultsEmpty() {
        XCTAssertTrue(SpccConstants.appStoreID.isEmpty)
        XCTAssertNil(SpccConstants.appStoreURL())
        XCTAssertNil(SpccConstants.reviewFallbackURL())
    }

    @MainActor
    private func clearWebDataStore() async {
        await withCheckedContinuation { continuation in
            WKWebsiteDataStore.default().removeData(
                ofTypes: WKWebsiteDataStore.allWebsiteDataTypes(),
                modifiedSince: .distantPast
            ) {
                continuation.resume()
            }
        }
    }

    @MainActor
    private func evalDict(_ webView: WKWebView, _ body: String) async throws -> [String: Any] {
        let raw = try await webView.callAsyncJavaScript(
            body,
            arguments: [:],
            in: nil,
            contentWorld: .page
        )
        return try XCTUnwrap(raw as? [String: Any])
    }

    @MainActor
    private func waitUntil(_ webView: WKWebView, timeout: TimeInterval = 10, conditionJS: String) async throws -> Bool {
        let deadline = Date().addingTimeInterval(timeout)
        while Date() < deadline {
            let res = try await evalDict(webView, "return { ok: Boolean(\(conditionJS)) };")
            if res["ok"] as? Bool == true {
                return true
            }
            try await Task.sleep(nanoseconds: 50_000_000)
        }
        return false
    }

    @MainActor
    func testWebViewOfflineLoadCryptoAndEndToEndFlow() async throws {
        await clearWebDataStore()

        let vc = SpccWebViewController()
        let window = UIWindow(frame: CGRect(x: 0, y: 0, width: 390, height: 844))
        window.rootViewController = vc
        window.makeKeyAndVisible()

        let loadDeadline = Date().addingTimeInterval(10)
        while !vc.pageLoaded && Date() < loadDeadline {
            try await Task.sleep(nanoseconds: 50_000_000)
        }
        XCTAssertTrue(vc.pageLoaded, "WKWebView failed to finish loading spcc://app/index.html")

        // 1. Verify secure context, WebCrypto round-trip, bridge presence, and App Store legal copy.
        let cryptoAndTerms = try await evalDict(vc.webView, """
        const enc = new TextEncoder();
        const dec = new TextDecoder();
        const salt = crypto.getRandomValues(new Uint8Array(20));
        const iv = crypto.getRandomValues(new Uint8Array(16));
        const material = await crypto.subtle.importKey("raw", enc.encode("test-pass"), "PBKDF2", false, ["deriveKey"]);
        const key = await crypto.subtle.deriveKey(
          { name: "PBKDF2", salt, iterations: 70000, hash: "SHA-256" },
          material,
          { name: "AES-CBC", length: 256 },
          false,
          ["encrypt", "decrypt"]
        );
        const ct = await crypto.subtle.encrypt({ name: "AES-CBC", iv }, key, enc.encode("spcc-ios-ok"));
        const pt = await crypto.subtle.decrypt({ name: "AES-CBC", iv }, key, ct);
        return {
          isSecureContext: window.isSecureContext,
          hasBridge: Boolean(window.webkit && window.webkit.messageHandlers && window.webkit.messageHandlers.spccBridge),
          roundTrip: dec.decode(pt),
          text: document.getElementById("app")?.textContent ?? ""
        };
        """)
        XCTAssertEqual(cryptoAndTerms["isSecureContext"] as? Bool, true)
        XCTAssertEqual(cryptoAndTerms["hasBridge"] as? Bool, true)
        XCTAssertEqual(cryptoAndTerms["roundTrip"] as? String, "spcc-ios-ok")

        let termsText = try XCTUnwrap(cryptoAndTerms["text"] as? String)
        XCTAssertTrue(termsText.contains("Terms of Use"))
        XCTAssertTrue(termsText.contains("8 December 2026"))
        XCTAssertTrue(termsText.contains("SILPIN LLC"))
        XCTAssertTrue(termsText.contains("App Store"))
        XCTAssertFalse(termsText.contains("Google Play"))
        XCTAssertFalse(termsText.contains("Android app"))
        XCTAssertFalse(termsText.contains("Jrrahman01"))

        // 2. Build a synthetic .spass file using WebCrypto and open it via handleOpenedURL.
        let spassBuilt = try await evalDict(vc.webView, """
        const enc = new TextEncoder();
        const b64 = (s) => {
          const bytes = enc.encode(s);
          let bin = "";
          for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
          return btoa(bin);
        };
        const plaintext = [
          "25",
          "true;true;true;true",
          "false",
          "next_table",
          "title;host_url;username_value;password_value;credential_memo;otp",
          [b64("Example"), b64("https://example.com"), b64("alice@example.com"), b64("s3cr3t!"), "", ""].join(";"),
          "next_table",
          "name_on_card;card_number;expiration_month;expiration_year;security_code;reserved_5",
          "next_table",
          "name;street_address;city;state;postal_code;country_code",
          "next_table",
          "note_title;note_detail",
          ""
        ].join("\\n");
        const salt = crypto.getRandomValues(new Uint8Array(20));
        const iv = crypto.getRandomValues(new Uint8Array(16));
        const mat = await crypto.subtle.importKey("raw", enc.encode("test-export-pass"), "PBKDF2", false, ["deriveKey"]);
        const key = await crypto.subtle.deriveKey(
          { name: "PBKDF2", salt, iterations: 70000, hash: "SHA-256" },
          mat,
          { name: "AES-CBC", length: 256 },
          false,
          ["encrypt"]
        );
        const cipher = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-CBC", iv }, key, enc.encode(plaintext)));
        const out = new Uint8Array(salt.length + iv.length + cipher.length);
        out.set(salt, 0);
        out.set(iv, salt.length);
        out.set(cipher, salt.length + iv.length);
        let bin = "";
        for (let i = 0; i < out.length; i++) bin += String.fromCharCode(out[i]);
        return { spassText: btoa(bin) };
        """)
        let spassText = try XCTUnwrap(spassBuilt["spassText"] as? String)
        let tempSpassURL = FileManager.default.temporaryDirectory.appendingPathComponent("e2e-sample.spass")
        try Data(spassText.utf8).write(to: tempSpassURL, options: .atomic)
        defer { try? FileManager.default.removeItem(at: tempSpassURL) }

        vc.handleOpenedURL(tempSpassURL)

        // Accept terms -> queued .spass opens password stage automatically.
        _ = try await evalDict(vc.webView, """
        document.querySelector('[data-testid="agree-terms"]')?.click();
        return {};
        """)
        let reachedPassword = try await waitUntil(vc.webView, conditionJS: "document.querySelector('#spass-password') !== null")
        XCTAssertTrue(reachedPassword, "Expected password stage after agreeing to terms with queued .spass file")

        let pwStage = try await evalDict(vc.webView, """
        const name = document.querySelector('[data-testid="filename"]')?.textContent ?? "";
        const pw = document.querySelector('#spass-password');
        pw.value = "test-export-pass";
        pw.dispatchEvent(new Event("input"));
        document.querySelector('[data-testid="convert"]')?.click();
        return { name };
        """)
        XCTAssertEqual(pwStage["name"] as? String, "e2e-sample.spass")

        let reachedVault = try await waitUntil(vc.webView, timeout: 15, conditionJS: "document.querySelector('[data-testid=\"vault\"]') !== null")
        XCTAssertTrue(reachedVault, "Expected vault stage after unlocking synthetic .spass file")

        let vaultData = try await evalDict(vc.webView, """
        const count = document.querySelector('[data-testid="logins-count"]')?.textContent ?? "";
        document.querySelector('[data-testid="menu"]')?.click();
        document.querySelector('[data-testid="menu-about"]')?.click();
        const about = document.querySelector('[data-testid="sheet-about"]')?.textContent ?? "";
        document.querySelector('[data-testid="about-licenses"]')?.click();
        const licenses = document.querySelector('[data-testid="sheet-licenses"]')?.textContent ?? "";
        document.querySelector('.sheet .x')?.click();
        return { count, about, licenses };
        """)
        XCTAssertEqual(vaultData["count"] as? String, "1")
        let aboutText = try XCTUnwrap(vaultData["about"] as? String)
        XCTAssertTrue(aboutText.contains("Provider: SILPIN LLC"))
        XCTAssertTrue(aboutText.contains("© 2026 SILPIN LLC"))
        XCTAssertTrue(aboutText.contains("App Store"))
        XCTAssertFalse(aboutText.contains("Google Play"))
        XCTAssertFalse(aboutText.contains("Jrrahman01"))
        let licensesText = try XCTUnwrap(vaultData["licenses"] as? String)
        XCTAssertTrue(licensesText.contains("StoreKit"))
        XCTAssertFalse(licensesText.contains("AndroidX"))

        // 3. Backgrounding must wipe the unlocked vault back to home stage.
        vc.handleDidEnterBackground()
        let wiped = try await waitUntil(
            vc.webView,
            timeout: 5,
            conditionJS: "document.querySelector('[data-testid=\"vault\"]') === null && document.querySelector('[data-testid=\"stage-home\"]') !== null"
        )
        XCTAssertTrue(wiped, "Expected handleDidEnterBackground() to wipe unlocked vault")
    }
}
