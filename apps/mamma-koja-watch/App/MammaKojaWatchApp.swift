import MammaKojaCore
import SwiftUI
import WidgetKit

@main
struct MammaKojaWatchApp: App {
  @State private var model = makeModel()

  private static func makeModel() -> WatchModel {
    let environment = SharedEnvironment()
    let preferences = environment.preferences
    // 앱 혼자 쓰던 자리에 저장한 아기를 이어서 보여준다.
    if preferences.selectedBabyId == nil {
      preferences.selectedBabyId = UserDefaults.standard.selectedBabyId
    }
    return WatchModel(
      server: environment.server, store: environment.store, preferences: preferences)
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
    // 앱이 새로 가져온 것이 다르면 시계 화면도 바로 새로 그린다.
    .onChange(of: model.phase) {
      WidgetCenter.shared.reloadAllTimelines()
    }
  }
}
