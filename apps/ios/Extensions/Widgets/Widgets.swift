import DopaminitaKit
import DopaminitaPhone
import SwiftUI
import WidgetKit

@main
struct Widgets: WidgetBundle {
  var body: some Widget {
    LockWidget()
    LockLiveActivity()
    AskControl()
  }
}

/// The app's words, in the language the app is in.
let widgetCopy = Copy(
  Memory(GroupShelf()).language ?? Copy.preferred(among: Bundle.main.preferredLocalizations))

/// "Ask for a PIN", for Control Center, the Lock Screen and the Action button.
struct AskControl: ControlWidget {
  var body: some ControlWidgetConfiguration {
    StaticControlConfiguration(kind: "ask") {
      ControlWidgetButton(action: AskIntent()) {
        Label("iphone.widget.askName", systemImage: "key.fill")
      }
    }
    .displayName("iphone.widget.askName")
    .description("iphone.widget.askDescription")
  }
}
