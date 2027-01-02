import DopaminitaKit
import DopaminitaLook
import DopaminitaPhone
import FamilyControls
import SwiftUI

extension View {
  /// Opens Apple's picker for each thing in `AppModel.choosing`, one after the
  /// other: only it may show which apps there are, and only iOS can read which
  /// were picked.
  func choosesApps() -> some View { modifier(ChoosesApps()) }
}

private struct ChoosesApps: ViewModifier {
  @Environment(AppModel.self) private var app
  @Environment(LockStore.self) private var store
  @Environment(\.copy) private var copy
  @State private var current: Block?
  @State private var isShown = false
  @State private var selection = FamilyActivitySelection()
  @State private var attempt = Attempt()

  func body(content: Content) -> some View {
    content
      .familyActivityPicker(
        headerText: copy("iphone.choose.header", ["name": current?.name ?? ""]), footerText: nil,
        isPresented: $isShown, selection: $selection
      )
      .onChange(of: app.choosing) { showNext() }
      .onChange(of: isShown) { if !isShown { keep() } }
      .alert(
        copy("common.error"),
        isPresented: Binding {
          attempt.problem != nil
        } set: { _ in
          attempt.problem = nil
        }
      ) {
        Button(copy("common.confirm")) {}
      } message: {
        Text(attempt.problem ?? "")
      }
  }

  private func showNext() {
    guard current == nil, let next = app.choosing.first else { return }
    current = next
    #if targetEnvironment(simulator)
      // There are no apps to pick from there.
      let name = next.name
      Task {
        await attempt.run(copy) { try await store.choose(Data(name.utf8), for: next.id) }
        finish(goesOn: true)
      }
    #else
      selection =
        store.choice(for: next.id).flatMap(FamilyActivitySelection.init(choice:))
        ?? FamilyActivitySelection()
      isShown = true
    #endif
  }

  private func keep() {
    guard let block = current else { return }
    let before = store.choice(for: block.id).flatMap(FamilyActivitySelection.init(choice:))
    // Left as it was, or left empty: whoever closes the picker is done with it.
    guard !selection.isEmpty, selection != before, let choice = selection.choice else {
      finish(goesOn: false)
      return
    }
    Task {
      // While this picker is on its way out, iOS shows neither the next one nor an alert.
      try? await Task.sleep(for: .seconds(0.6))
      let isKept = await attempt.run(copy) { try await store.choose(choice, for: block.id) }
      finish(goesOn: isKept)
    }
  }

  private func finish(goesOn: Bool) {
    current = nil
    app.choosing = goesOn ? Array(app.choosing.dropFirst()) : []
  }
}
