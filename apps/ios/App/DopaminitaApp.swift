import BackgroundTasks
import DopaminitaKit
import DopaminitaLook
import SwiftUI

@main
struct DopaminitaApp: App {
  @State private var app = AppModel.launch()
  @Environment(\.scenePhase) private var phase

  var body: some Scene {
    WindowGroup {
      RootView()
        .environment(app)
        .environment(app.store)
        .environment(\.copy, app.copy)
        .environment(\.isStill, app.isStill)
        .environment(\.locale, app.copy.locale)
        .tint(.ownInk)
        .onReceive(NotificationCenter.default.publisher(for: AskIntent.isWanted)) { _ in
          app.cameBack()
        }
        .task(id: phase) {
          guard phase == .active else { return }
          app.cameBack()
          async let time: Void = app.store.keepTime()
          async let looks: Void = app.store.keepLooking()
          _ = await (time, looks)
        }
    }
    .onChange(of: phase) { _, phase in
      if phase == .background { AppModel.planLook() }
    }
    .backgroundTask(.appRefresh(AppModel.lookTask)) {
      AppModel.planLook()
      await app.store.look()
    }
  }
}
