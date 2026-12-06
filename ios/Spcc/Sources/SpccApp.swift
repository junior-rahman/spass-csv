import SwiftUI

private final class AppShellState: ObservableObject {
    @Published var externalFlowActive = false
    let controller = SpccWebViewController()

    init() {
        controller.onExternalFlowChanged = { [weak self] active in
            DispatchQueue.main.async {
                self?.externalFlowActive = active
            }
        }
    }
}

private struct SpccWebViewRepresentable: UIViewControllerRepresentable {
    let controller: SpccWebViewController

    func makeUIViewController(context: Context) -> SpccWebViewController {
        controller
    }

    func updateUIViewController(_ uiViewController: SpccWebViewController, context: Context) {}
}

@main
struct SpccApp: App {
    @StateObject private var shell = AppShellState()
    @Environment(\.scenePhase) private var scenePhase

    var body: some Scene {
        WindowGroup {
            ZStack {
                SpccWebViewRepresentable(controller: shell.controller)
                    .ignoresSafeArea()

                if scenePhase != .active && !shell.externalFlowActive {
                    Color(red: 0x18 / 255.0, green: 0x17 / 255.0, blue: 0x16 / 255.0)
                        .ignoresSafeArea()
                        .accessibilityHidden(true)
                }
            }
            .preferredColorScheme(.dark)
            .onChange(of: scenePhase) { phase in
                if phase == .background {
                    shell.controller.handleDidEnterBackground()
                }
            }
            .onOpenURL { url in
                shell.controller.handleOpenedURL(url)
            }
        }
    }
}
