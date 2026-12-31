import StoreKit
import UIKit
import UniformTypeIdentifiers
import WebKit

private final class WeakScriptMessageHandler: NSObject, WKScriptMessageHandlerWithReply {
    weak var target: WKScriptMessageHandlerWithReply?

    init(_ target: WKScriptMessageHandlerWithReply) {
        self.target = target
    }

    func userContentController(
        _ userContentController: WKUserContentController,
        didReceive message: WKScriptMessage,
        replyHandler: @escaping (Any?, String?) -> Void
    ) {
        guard let target else {
            replyHandler(nil, "deallocated")
            return
        }
        target.userContentController(userContentController, didReceive: message, replyHandler: replyHandler)
    }
}

final class SpccWebViewController: UIViewController, WKNavigationDelegate, WKScriptMessageHandlerWithReply, UIDocumentPickerDelegate {
    private enum PickerMode {
        case openFile
        case saveCsv
    }

    private static let canvasColor = UIColor(red: 0x18 / 255.0, green: 0x17 / 255.0, blue: 0x16 / 255.0, alpha: 1.0)

    private(set) var webView: WKWebView!
    private let schemeHandler = SpccSchemeHandler()
    private let exportTempFile = ExportTempFile()

    private var pendingPickReply: ((Any?, String?) -> Void)?
    private var pendingSaveReply: ((Any?, String?) -> Void)?
    private var pickerMode: PickerMode?

    private(set) var pageLoaded = false
    private var pendingOpenedFile: (name: String, base64: String, tooLarge: Bool)?
    private var reviewInFlight = false
    private var reviewShown = false
    private var reviewObserver: NSObjectProtocol?

    var onExternalFlowChanged: ((Bool) -> Void)?

    var isExternalFlowActive: Bool {
        pendingPickReply != nil || pendingSaveReply != nil
    }

    override var preferredStatusBarStyle: UIStatusBarStyle {
        .lightContent
    }

    override func viewDidLoad() {
        super.viewDidLoad()
        view.backgroundColor = Self.canvasColor

        let config = WKWebViewConfiguration()
        config.setURLSchemeHandler(schemeHandler, forURLScheme: SpccConstants.scheme)
        config.preferences.javaScriptCanOpenWindowsAutomatically = false
        config.defaultWebpagePreferences.allowsContentJavaScript = true
        config.userContentController.addScriptMessageHandler(
            WeakScriptMessageHandler(self),
            contentWorld: .page,
            name: "spccBridge"
        )

        let web = WKWebView(frame: .zero, configuration: config)
        if #available(iOS 16.4, *) {
            web.isInspectable = false
        }
        web.navigationDelegate = self
        web.allowsLinkPreview = false
        web.allowsBackForwardNavigationGestures = false
        web.isOpaque = false
        web.backgroundColor = Self.canvasColor
        web.scrollView.backgroundColor = Self.canvasColor
        web.translatesAutoresizingMaskIntoConstraints = false

        view.addSubview(web)
        NSLayoutConstraint.activate([
            web.topAnchor.constraint(equalTo: view.safeAreaLayoutGuide.topAnchor),
            web.leadingAnchor.constraint(equalTo: view.safeAreaLayoutGuide.leadingAnchor),
            web.trailingAnchor.constraint(equalTo: view.safeAreaLayoutGuide.trailingAnchor),
            web.bottomAnchor.constraint(equalTo: view.bottomAnchor)
        ])

        webView = web
        webView.load(URLRequest(url: SpccConstants.startURL))

        reviewObserver = NotificationCenter.default.addObserver(
            forName: UIApplication.willResignActiveNotification,
            object: nil,
            queue: .main
        ) { [weak self] _ in
            guard let self, self.reviewInFlight else { return }
            self.reviewShown = true
        }
    }

    deinit {
        if let reviewObserver {
            NotificationCenter.default.removeObserver(reviewObserver)
        }
    }

    // MARK: - WKNavigationDelegate

    func webView(
        _ webView: WKWebView,
        decidePolicyFor navigationAction: WKNavigationAction,
        decisionHandler: @escaping (WKNavigationActionPolicy) -> Void
    ) {
        decisionHandler(SpccConstants.isAllowedNavigationURL(navigationAction.request.url) ? .allow : .cancel)
    }

    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
        pageLoaded = false
        exportTempFile.cleanup()
        if let pickReply = pendingPickReply {
            pendingPickReply = nil
            pickReply(["ok": false], nil)
        }
        if let saveReply = pendingSaveReply {
            pendingSaveReply = nil
            saveReply(["type": "saved", "ok": false], nil)
        }
        pickerMode = nil
        onExternalFlowChanged?(false)
        webView.load(URLRequest(url: SpccConstants.startURL))
    }

    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
        pageLoaded = true
        if let pending = pendingOpenedFile {
            pendingOpenedFile = nil
            deliverFileToPage(name: pending.name, base64: pending.base64, tooLarge: pending.tooLarge)
        }
    }

    // MARK: - WKScriptMessageHandlerWithReply

    func userContentController(
        _ userContentController: WKUserContentController,
        didReceive message: WKScriptMessage,
        replyHandler: @escaping (Any?, String?) -> Void
    ) {
        guard message.frameInfo.isMainFrame,
              message.frameInfo.securityOrigin.protocol == SpccConstants.scheme,
              message.frameInfo.securityOrigin.host == SpccConstants.assetHost else {
            replyHandler(nil, "unauthorized")
            return
        }

        guard let body = message.body as? [String: Any],
              let type = body["type"] as? String else {
            replyHandler(nil, "invalid-payload")
            return
        }

        switch type {
        case "pickFile":
            handlePickFile(replyHandler: replyHandler)
        case "save":
            let fileName = SpccConstants.sanitizeFileName(body["fileName"] as? String)
            let csv = body["csv"] as? String ?? ""
            handleSaveCsv(fileName: fileName, csv: csv, replyHandler: replyHandler)
        case "share":
            presentShareSheet()
            replyHandler(["ok": true], nil)
        case "rate":
            requestAppRating()
            replyHandler(["ok": true], nil)
        case "purge":
            purgeSessionCaches()
            replyHandler(["ok": true], nil)
        default:
            replyHandler(nil, "unknown-type")
        }
    }

    private func handlePickFile(replyHandler: @escaping (Any?, String?) -> Void) {
        guard !isExternalFlowActive else {
            replyHandler(["ok": false], nil)
            return
        }
        pendingPickReply = replyHandler
        pickerMode = .openFile
        onExternalFlowChanged?(true)

        let picker = UIDocumentPickerViewController(forOpeningContentTypes: [.item], asCopy: true)
        picker.allowsMultipleSelection = false
        picker.delegate = self
        present(picker, animated: true)
    }

    private func handleSaveCsv(fileName: String, csv: String, replyHandler: @escaping (Any?, String?) -> Void) {
        if let existing = pendingSaveReply {
            pendingSaveReply = nil
            existing(["type": "saved", "ok": false], nil)
        }
        guard pendingPickReply == nil else {
            replyHandler(["type": "saved", "ok": false], nil)
            return
        }

        do {
            let fileURL = try exportTempFile.write(csv: csv, fileName: fileName)
            pendingSaveReply = replyHandler
            pickerMode = .saveCsv
            onExternalFlowChanged?(true)

            let picker = UIDocumentPickerViewController(forExporting: [fileURL], asCopy: true)
            picker.delegate = self
            present(picker, animated: true)
        } catch {
            exportTempFile.cleanup()
            replyHandler(["type": "saved", "ok": false], nil)
        }
    }

    private func presentShareSheet() {
        let activity = UIActivityViewController(activityItems: SpccConstants.shareItems(), applicationActivities: nil)
        if let popover = activity.popoverPresentationController {
            popover.sourceView = view
            popover.sourceRect = CGRect(x: view.bounds.midX, y: 80, width: 1, height: 1)
        }
        present(activity, animated: true)
    }

    private func requestAppRating() {
        guard !reviewInFlight else { return }
        reviewInFlight = true
        reviewShown = false

        if let scene = view.window?.windowScene {
            AppStore.requestReview(in: scene)
        }

        DispatchQueue.main.asyncAfter(deadline: .now() + 1.2) { [weak self] in
            guard let self else { return }
            let shown = self.reviewShown
            self.reviewInFlight = false
            if !shown, let url = SpccConstants.reviewFallbackURL() {
                UIApplication.shared.open(url)
            }
        }
    }

    // MARK: - UIDocumentPickerDelegate

    func documentPicker(_ controller: UIDocumentPickerViewController, didPickDocumentsAt urls: [URL]) {
        let mode = pickerMode
        pickerMode = nil

        switch mode {
        case .openFile:
            let reply = pendingPickReply
            pendingPickReply = nil
            onExternalFlowChanged?(false)
            guard let url = urls.first else {
                reply?(["ok": false], nil)
                return
            }
            defer { try? FileManager.default.removeItem(at: url) }
            let payload = readFilePayload(from: url)
            if let payload {
                reply?([
                    "ok": true,
                    "name": payload.name,
                    "dataBase64": payload.base64,
                    "tooLarge": payload.tooLarge
                ], nil)
            } else {
                reply?(["ok": false], nil)
            }

        case .saveCsv:
            let reply = pendingSaveReply
            pendingSaveReply = nil
            onExternalFlowChanged?(false)
            exportTempFile.cleanup()
            reply?(["type": "saved", "ok": !urls.isEmpty], nil)

        case nil:
            onExternalFlowChanged?(false)
        }
    }

    func documentPickerWasCancelled(_ controller: UIDocumentPickerViewController) {
        let mode = pickerMode
        pickerMode = nil
        onExternalFlowChanged?(false)

        switch mode {
        case .openFile:
            let reply = pendingPickReply
            pendingPickReply = nil
            reply?(["ok": false], nil)
        case .saveCsv:
            let reply = pendingSaveReply
            pendingSaveReply = nil
            exportTempFile.cleanup()
            reply?(["type": "saved", "ok": false], nil)
        case nil:
            break
        }
    }

    // MARK: - External .spass open & background lifecycle

    func handleOpenedURL(_ url: URL) {
        let scoped = url.startAccessingSecurityScopedResource()
        defer {
            if scoped { url.stopAccessingSecurityScopedResource() }
        }
        guard let payload = readFilePayload(from: url) else { return }
        if pageLoaded {
            deliverFileToPage(name: payload.name, base64: payload.base64, tooLarge: payload.tooLarge)
        } else {
            pendingOpenedFile = payload
        }
    }

    func handleDidEnterBackground() {
        guard !isExternalFlowActive else { return }
        webView?.evaluateJavaScript("window.spccBackground && window.spccBackground()", completionHandler: nil)
        purgeSessionCaches()
    }

    func purgeSessionCaches() {
        exportTempFile.cleanup()
        let cacheTypes: Set<String> = [
            WKWebsiteDataTypeDiskCache,
            WKWebsiteDataTypeMemoryCache,
            WKWebsiteDataTypeFetchCache,
            WKWebsiteDataTypeOfflineWebApplicationCache
        ]
        WKWebsiteDataStore.default().removeData(ofTypes: cacheTypes, modifiedSince: .distantPast) {}
    }

    private func readFilePayload(from url: URL) -> (name: String, base64: String, tooLarge: Bool)? {
        let name = url.lastPathComponent.isEmpty ? "export.spass" : url.lastPathComponent
        let fileSize = try? url.resourceValues(forKeys: [.fileSizeKey]).fileSize
        if let fileSize, fileSize > SpccConstants.maxSpassBytes {
            return (name, "", true)
        }
        guard let data = try? Data(contentsOf: url) else { return nil }
        if data.count > SpccConstants.maxSpassBytes {
            return (name, "", true)
        }
        return (name, data.base64EncodedString(), false)
    }

    private func deliverFileToPage(name: String, base64: String, tooLarge: Bool) {
        let args: [Any] = [name, base64, tooLarge]
        guard let jsonData = try? JSONSerialization.data(withJSONObject: args),
              let jsonArgs = String(data: jsonData, encoding: .utf8) else { return }
        webView.evaluateJavaScript("window.spccOpenFile && window.spccOpenFile(...\(jsonArgs))", completionHandler: nil)
    }
}
