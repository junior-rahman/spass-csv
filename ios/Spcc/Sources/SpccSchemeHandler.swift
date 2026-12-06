import Foundation
import WebKit

final class SpccSchemeHandler: NSObject, WKURLSchemeHandler {
    private let lock = NSLock()
    private var stoppedTasks = Set<ObjectIdentifier>()

    func webView(_ webView: WKWebView, start urlSchemeTask: WKURLSchemeTask) {
        let taskID = ObjectIdentifier(urlSchemeTask)
        lock.lock()
        stoppedTasks.remove(taskID)
        lock.unlock()

        guard let url = urlSchemeTask.request.url,
              let asset = SpccConstants.allowedAssetPath(url),
              let fileURL = Bundle.main.url(
                  forResource: asset.resource,
                  withExtension: asset.ext,
                  subdirectory: "WebBundle"
              ),
              let data = try? Data(contentsOf: fileURL) else {
            finishWithError(urlSchemeTask, taskID: taskID, code: NSURLErrorFileDoesNotExist)
            return
        }

        let headers = [
            "Content-Type": asset.mimeType,
            "Content-Length": "\(data.count)",
            "Cache-Control": "no-store"
        ]
        let response = HTTPURLResponse(
            url: url,
            statusCode: 200,
            httpVersion: "HTTP/1.1",
            headerFields: headers
        ) ?? URLResponse(
            url: url,
            mimeType: asset.mimeType,
            expectedContentLength: data.count,
            textEncodingName: "utf-8"
        )

        lock.lock()
        let isStopped = stoppedTasks.contains(taskID)
        lock.unlock()
        guard !isStopped else { return }

        urlSchemeTask.didReceive(response)
        urlSchemeTask.didReceive(data)
        urlSchemeTask.didFinish()
    }

    func webView(_ webView: WKWebView, stop urlSchemeTask: WKURLSchemeTask) {
        let taskID = ObjectIdentifier(urlSchemeTask)
        lock.lock()
        stoppedTasks.insert(taskID)
        lock.unlock()
    }

    private func finishWithError(_ task: WKURLSchemeTask, taskID: ObjectIdentifier, code: Int) {
        lock.lock()
        let isStopped = stoppedTasks.contains(taskID)
        lock.unlock()
        guard !isStopped else { return }
        task.didFailWithError(NSError(domain: NSURLErrorDomain, code: code))
    }
}
