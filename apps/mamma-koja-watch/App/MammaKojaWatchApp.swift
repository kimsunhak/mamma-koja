import MammaKojaCore
import SwiftUI

@main
struct MammaKojaWatchApp: App {
  @State private var model = WatchModel(
    server: HTTPWatchServer(origin: serverOrigin),
    store: KeychainCredentialStore(service: "mamma-koja-watch"))

  private static var serverOrigin: URL {
    guard let value = Bundle.main.object(forInfoDictionaryKey: "ServerOrigin") as? String,
      let url = URL(string: value), url.host() != nil
    else { fatalError("Config/Local.xcconfig 의 서버 주소를 읽지 못했다") }
    return url
  }

  var body: some Scene {
    WindowGroup {
      RootView(model: model)
    }
  }
}

private struct RootView: View {
  let model: WatchModel
  @Environment(\.scenePhase) private var scenePhase

  var body: some View {
    Group {
      switch model.phase {
      case .pairing(let code):
        PairingView(code: code, problem: model.problem)
      case .connected(let status):
        HomeView(model: model, status: status)
      }
    }
    .task(id: scenePhase) {
      if scenePhase == .active { await model.run() }
    }
  }
}
