import Foundation

enum SpccConstants {
    static let scheme = "spcc"
    static let assetHost = "app"
    static let assetOrigin = "spcc://app"
    static let startURL = URL(string: "spcc://app/index.html")!

    static let shareTitle = "Spcc: export to CSV"
    static let shareText = "Spcc converts a Samsung Pass .spass export to CSV for your password manager, offline on your phone."

    /// Set to the App Store Connect numeric ID once the listing is created (e.g. "6740000000").
    static let appStoreID = ""

    static let maxSpassBytes = 64 * 1024 * 1024
    static let safeNamePattern = "^spcc-[a-z0-9-]+\\.csv$"
    static let safeNameRegex = try! NSRegularExpression(pattern: safeNamePattern)

    static func sanitizeFileName(_ raw: String?) -> String {
        guard let raw, !raw.isEmpty else { return "spcc-other.csv" }
        let range = NSRange(raw.startIndex..<raw.endIndex, in: raw)
        return safeNameRegex.firstMatch(in: raw, range: range) != nil ? raw : "spcc-other.csv"
    }

    static func isAllowedNavigationURL(_ url: URL?) -> Bool {
        guard let url else { return false }
        return url.scheme?.lowercased() == scheme && url.host?.lowercased() == assetHost
    }

    static func allowedAssetPath(_ url: URL) -> (resource: String, ext: String, mimeType: String)? {
        guard isAllowedNavigationURL(url) else { return nil }
        switch url.path {
        case "/index.html":
            return ("index", "html", "text/html; charset=utf-8")
        case "/app.js":
            return ("app", "js", "application/javascript; charset=utf-8")
        default:
            return nil
        }
    }

    static func appStoreURL() -> URL? {
        let trimmed = appStoreID.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !trimmed.isEmpty else { return nil }
        return URL(string: "https://apps.apple.com/app/id\(trimmed)")
    }

    static func reviewFallbackURL() -> URL? {
        let trimmed = appStoreID.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !trimmed.isEmpty else { return nil }
        return URL(string: "https://apps.apple.com/app/id\(trimmed)?action=write-review")
    }

    static func shareItems() -> [Any] {
        if let url = appStoreURL() {
            return ["\(shareText)\n\(url.absoluteString)"]
        }
        return [shareText]
    }
}
