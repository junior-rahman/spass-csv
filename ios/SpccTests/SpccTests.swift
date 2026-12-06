import XCTest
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

    @MainActor
    func testWebViewOfflineLoadCryptoAndIosCopy() async throws {
        let vc = SpccWebViewController()
        let window = UIWindow(frame: CGRect(x: 0, y: 0, width: 390, height: 844))
        window.rootViewController = vc
        window.makeKeyAndVisible()

        let deadline = Date().addingTimeInterval(10)
        while !vc.pageLoaded && Date() < deadline {
            try await Task.sleep(nanoseconds: 50_000_000)
        }
        XCTAssertTrue(vc.pageLoaded, "WKWebView failed to finish loading spcc://app/index.html")

        let checkScript = """
        (async () => {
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
        })()
        """

        let raw = try await vc.webView.callAsyncJavaScript(
            "return await (\(checkScript));",
            arguments: [:],
            in: nil,
            contentWorld: .page
        )
        let dict = try XCTUnwrap(raw as? [String: Any])
        XCTAssertEqual(dict["isSecureContext"] as? Bool, true)
        XCTAssertEqual(dict["hasBridge"] as? Bool, true)
        XCTAssertEqual(dict["roundTrip"] as? String, "spcc-ios-ok")

        let text = try XCTUnwrap(dict["text"] as? String)
        XCTAssertTrue(text.contains("Terms of Use"))
        XCTAssertTrue(text.contains("App Store"))
        XCTAssertFalse(text.contains("Google Play"))
        XCTAssertFalse(text.contains("Android app"))
    }
}
