import Foundation

final class ExportTempFile {
    private var directoryURL: URL?
    private(set) var fileURL: URL?

    func write(csv: String, fileName: String) throws -> URL {
        cleanup()
        let safeName = SpccConstants.sanitizeFileName(fileName)
        let dir = FileManager.default.temporaryDirectory
            .appendingPathComponent("spcc-export-\(UUID().uuidString)", isDirectory: true)
        try FileManager.default.createDirectory(at: dir, withIntermediateDirectories: true)
        let target = dir.appendingPathComponent(safeName, isDirectory: false)
        let data = Data(csv.utf8)
        try data.write(to: target, options: [.atomic, .completeFileProtection])
        directoryURL = dir
        fileURL = target
        return target
    }

    func cleanup() {
        if let dir = directoryURL {
            try? FileManager.default.removeItem(at: dir)
        }
        directoryURL = nil
        fileURL = nil
    }

    deinit {
        cleanup()
    }
}
