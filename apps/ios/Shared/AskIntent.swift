import AppIntents
import DopaminitaKit
import DopaminitaPhone
import Foundation

/// Opens the app where a request is written: for Control Center, the Lock
/// Screen and the Action button. In the app and in the widgets, as iOS wants it.
struct AskIntent: OpenIntent {
  static let title: LocalizedStringResource = "iphone.widget.askName"
  static let description = IntentDescription("iphone.widget.askDescription")

  @Parameter(title: "iphone.widget.askName", default: .ask)
  var target: Place

  enum Place: String, AppEnum {
    case ask

    static let typeDisplayRepresentation = TypeDisplayRepresentation(name: "iphone.widget.name")
    static let caseDisplayRepresentations: [Place: DisplayRepresentation] = [
      .ask: DisplayRepresentation(title: "iphone.widget.askName")
    ]
  }

  func perform() async throws -> some IntentResult {
    Memory(GroupShelf()).wanted = .init(blockId: nil, at: Date())
    // The app may have looked for it before this ran.
    NotificationCenter.default.post(name: Self.isWanted, object: nil)
    return .result()
  }

  static let isWanted = Notification.Name("dopaminita.ask")
}
