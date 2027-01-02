import BackgroundTasks
import DopaminitaKit
import DopaminitaPhone
import Foundation
import Observation
import WidgetKit

/// Where the person is in the app, and what it may do on this phone.
@MainActor
@Observable
final class AppModel {
  enum Place: Hashable {
    case chat, apps, guardians, settings
  }

  enum Sheet: Identifiable, Equatable {
    /// With the thing that was tapped already picked.
    case ask(blockId: String?)
    case addApp
    case editApp(Block)
    case invite
    case link(Guardian, InviteLink)
    case editGuardian(Guardian)

    var id: String {
      switch self {
      case .ask: "ask"
      case .addApp: "add-app"
      case .editApp(let block): "app-\(block.id)"
      case .invite: "invite"
      case .link(let guardian, _): "link-\(guardian.id)"
      case .editGuardian(let guardian): "guardian-\(guardian.id)"
      }
    }
  }

  let store: LockStore
  let copy: Copy
  let access: any PhoneAccess
  let isStill: Bool

  var place = Place.chat
  var sheet: Sheet?
  /// What its apps are being chosen for, with the next ones after it.
  var choosing: [Block] = []

  init(store: LockStore, access: any PhoneAccess, isStill: Bool = false) {
    self.isStill = isStill
    self.store = store
    self.copy = store.copy
    self.access = access
  }

  static func launch() -> AppModel {
    #if DEBUG
      if let demo = Demo.app() { return demo }
    #endif
    let language = Copy.preferred(among: Bundle.main.preferredLocalizations)
    let parts = PhoneParts(language: language)
    parts.memory.language = language
    let follower = LockFollower(copy: parts.copy)
    let store = LockStore(
      server: parts.server, keeper: parts.keeper, memory: parts.memory, engine: parts.engine,
      copy: parts.copy,
      onChange: { snapshot in
        WidgetCenter.shared.reloadAllTimelines()
        follower.follow(snapshot)
      })
    // What the Lock Screen shows is from the last time, and may be over since.
    follower.follow(store.snapshot)
    return AppModel(store: store, access: SystemAccess())
  }

  /// Somebody tapped "ask" in front of a locked app, which brought them here.
  func cameBack() {
    guard store.phase == .ready, let wanted = store.takeWanted() else { return }
    place = .chat
    if store.state == .guarding { sheet = .ask(blockId: wanted.blockId) }
  }

  func open(_ url: URL) {
    guard url.scheme == "dopaminita", store.phase == .ready else { return }
    place = .chat
    if url.host() == "ask", store.state == .guarding { sheet = .ask(blockId: nil) }
  }

  // MARK: Looking while it is closed

  nonisolated static let lookTask = "com.dopaminita.app.look"

  /// iOS says when, which is when this person usually opens the app.
  nonisolated static func planLook() {
    let request = BGAppRefreshTaskRequest(identifier: lookTask)
    request.earliestBeginDate = Date(timeIntervalSinceNow: 15 * 60)
    try? BGTaskScheduler.shared.submit(request)
  }
}
