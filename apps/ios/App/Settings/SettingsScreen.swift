import DopaminitaKit
import DopaminitaLook
import DopaminitaPhone
import SwiftUI

struct SettingsScreen: View {
  @Environment(AppModel.self) private var app
  @Environment(LockStore.self) private var store
  @Environment(\.copy) private var copy

  var body: some View {
    NavigationStack {
      Form {
        if let lock = store.lock {
          TheLock(lock: lock)
          ThisPhone()
          OtherDevices(lock: lock)
        }
        TheAccount()
        Papers()
      }
      .scrollContentBackground(.hidden)
      .scrollEdgeEffectStyle(.soft, for: .vertical)
      .background { Room(store.state.mood) }
      .navigationTitle(copy("settings.title"))
    }
  }
}

/// Who holds the keys, and how to get them back.
private struct TheLock: View {
  let lock: Lock
  @Environment(AppModel.self) private var app
  @Environment(LockStore.self) private var store
  @Environment(\.copy) private var copy
  @State private var isTurningOff = false
  @State private var attempt = Attempt()

  var body: some View {
    let isLoose = lock.isLoose(at: store.serverTime())
    Section {
      HStack(spacing: 14) {
        DopaminitaStill(lock.lock.isOn ? .guarding : .idle, size: 64)
        Text(said).font(.subheadline)
      }
      if !lock.lock.isOn {
        Button(copy("lock.rules.finishSetup")) { app.place = .chat }
      } else if isLoose {
        Button(copy("lock.rules.turnOff"), role: .destructive) { isTurningOff = true }
          .disabled(attempt.isRunning)
      } else if lock.request?.isWaiting == true {
        Button(copy("lock.rules.waiting")) { app.place = .chat }
      } else {
        Button(copy("lock.apps.askRules")) { app.sheet = .ask(blockId: nil) }
      }
    } header: {
      Text(copy("settings.sections.lock"))
    } footer: {
      if let problem = attempt.problem {
        Text(problem).foregroundStyle(Color.badInk)
      } else if lock.lock.isOn, !isLoose {
        Text(copy("lock.rules.lockedHint"))
      }
    }
    .alert(copy("lock.rules.turnOffTitle"), isPresented: $isTurningOff) {
      Button(copy("common.cancel"), role: .cancel) {}
      Button(copy("lock.rules.turnOffShort"), role: .destructive) {
        Task { await attempt.run(copy) { try await store.turnOff() } }
      }
    } message: {
      Text(copy("lock.rules.turnOffBody"))
    }
  }

  private var said: String {
    guard lock.lock.isOn, let lockedAt = lock.lock.lockedAt else {
      return copy("lock.rules.offBody")
    }
    return copy("lock.rules.lockedBody", ["date": copy.day(lockedAt)])
  }
}

/// What only this iPhone decides.
private struct ThisPhone: View {
  @Environment(AppModel.self) private var app
  @Environment(LockStore.self) private var store
  @Environment(\.copy) private var copy
  @Environment(\.openURL) private var openURL
  @Environment(\.scenePhase) private var phase
  @State private var hasNotifications: Bool?
  @State private var isRefused = false

  var body: some View {
    Section {
      row(
        copy("iphone.settings.screenTime"), "hourglass", isOn: store.protection == .on, action: mend
      )
      row(
        copy("iphone.settings.notifications"), "bell.badge.fill", isOn: hasNotifications == true,
        action: ring)
      Toggle(isOn: keepsApps) {
        Label(copy("iphone.settings.keepsApps"), systemImage: "trash.slash.fill")
      }
      .accessibilityIdentifier("keeps-apps")
    } header: {
      Text(copy("iphone.settings.thisPhone"))
    } footer: {
      if isRefused {
        Text(copy("iphone.settings.keepsAppsLocked")).foregroundStyle(Color.badInk)
      } else {
        Text(copy("iphone.settings.keepsAppsHint"))
      }
    }
    .task(id: phase) { hasNotifications = await app.access.hasNotifications() }
  }

  private var keepsApps: Binding<Bool> {
    Binding {
      store.keepsApps
    } set: {
      isRefused = !store.keepApps($0)
    }
  }

  @ViewBuilder
  private func row(_ title: String, _ symbol: String, isOn: Bool, action: (() -> Void)?)
    -> some View
  {
    let said = LabeledContent {
      Text(isOn ? copy("iphone.settings.on") : copy("iphone.settings.off"))
        .foregroundStyle(isOn ? AnyShapeStyle(.secondary) : AnyShapeStyle(Color.badInk))
    } label: {
      Label(title, systemImage: symbol)
    }
    if let action { Button(action: action) { said }.foregroundStyle(.primary) } else { said }
  }

  /// Nothing to tap where there is nothing to fix.
  private var mend: (() -> Void)? {
    guard store.protection == .off else { return nil }
    return { app.place = .chat }
  }

  private var ring: (() -> Void)? {
    guard hasNotifications != true else { return nil }
    return { allowNotifications() }
  }

  private func allowNotifications() {
    Task {
      // Asked once already: from there on only the Settings app can change it.
      if hasNotifications == false, let settings = URL(string: UIApplication.openSettingsURLString)
      {
        openURL(settings)
      } else {
        hasNotifications = await app.access.askForNotifications()
      }
    }
  }
}

private struct OtherDevices: View {
  let lock: Lock
  @Environment(LockStore.self) private var store
  @Environment(\.copy) private var copy
  @State private var forgetting: Device?
  @State private var attempt = Attempt()

  var body: some View {
    let others = lock.devices.filter { $0.id != store.deviceId }
    Section {
      ForEach(others) { device in
        LabeledContent {
          Text(said(device)).foregroundStyle(device.state == .on ? Color.goodInk : .badInk)
        } label: {
          Label(device.name, systemImage: device.kind == .iphone ? "iphone" : "globe")
          Text(copy("lock.devices.lastSeen", ["when": ago(device.lastSeenAt)]))
        }
        .swipeActions {
          Button(copy("lock.devices.remove")) { forgetting = device }.tint(.red)
        }
      }
      if !others.contains(where: { $0.kind == .chrome }) {
        Link(destination: Build.web.appending(path: "devices")) {
          Label(copy("lock.devices.getChrome"), systemImage: "puzzlepiece.extension.fill")
        }
      }
    } header: {
      Text(copy("iphone.settings.otherDevices"))
    } footer: {
      if let problem = attempt.problem { Text(problem).foregroundStyle(Color.badInk) }
    }
    .alert(
      copy("lock.devices.removeTitle", ["name": forgetting?.name ?? ""]),
      isPresented: Binding {
        forgetting != nil
      } set: {
        if !$0 { forgetting = nil }
      },
      presenting: forgetting
    ) { device in
      Button(copy("common.cancel"), role: .cancel) {}
      Button(copy("lock.devices.remove"), role: .destructive) {
        Task { await attempt.run(copy) { try await store.forget(device) } }
      }
    } message: { _ in
      Text(copy("lock.devices.removeBody"))
    }
  }

  private func said(_ device: Device) -> String {
    switch device.state {
    case .on: copy("lock.devices.states.on")
    case .off: copy("lock.devices.states.off")
    case .quiet: copy("lock.devices.states.quiet")
    case .gone: copy("lock.devices.states.gone")
    }
  }

  private func ago(_ date: Date) -> String {
    let style = Date.RelativeFormatStyle(
      presentation: .numeric, unitsStyle: .wide, locale: copy.locale)
    return store.phoneTime(date).formatted(style)
  }
}

private struct TheAccount: View {
  @Environment(LockStore.self) private var store
  @Environment(\.copy) private var copy
  @State private var isLeaving = false
  @State private var isDeleting = false

  var body: some View {
    Section(copy("settings.account.title")) {
      if let profile = store.profile {
        LabeledContent(copy("settings.sections.profile")) { Text(profile.email) }
      }
      Link(destination: Build.web.appending(path: "settings")) {
        LabeledContent(copy("iphone.settings.password")) {
          Text(copy("iphone.settings.onTheWeb")).foregroundStyle(.secondary)
        }
      }
      .foregroundStyle(.primary)
      Button(copy("settings.signOut")) { isLeaving = true }
        .accessibilityIdentifier("sign-out")
        .confirmationDialog(
          copy("settings.signOut"), isPresented: $isLeaving, titleVisibility: .hidden
        ) {
          Button(copy("settings.signOut")) { Task { await store.signOut() } }
        } message: {
          Text(copy("iphone.settings.signOutBody"))
        }
      Button(copy("settings.account.delete"), role: .destructive) { isDeleting = true }
        .accessibilityIdentifier("delete-account")
        .sheet(isPresented: $isDeleting) { DeleteAccountSheet() }
    }
  }
}

private struct DeleteAccountSheet: View {
  @Environment(LockStore.self) private var store
  @Environment(\.copy) private var copy
  @State private var typed = ""
  @State private var attempt = Attempt()

  var body: some View {
    let word = copy("settings.account.deleteWord")
    // Without a password there is a word to type, so that no tap does it alone.
    let hasPassword = store.profile?.hasPassword ?? true
    FormSheet(title: copy("settings.account.deleteTitle")) {
      Section {
        if hasPassword {
          SecureField(copy("settings.account.deletePassword"), text: $typed)
            .textContentType(.password)
            .accessibilityIdentifier("delete-password")
        } else {
          TextField(word, text: $typed)
            .textInputAutocapitalization(.characters)
            .autocorrectionDisabled()
        }
      } header: {
        Text(
          hasPassword
            ? copy("settings.account.deletePassword")
            : copy("settings.account.deleteTyped", ["word": word]))
      } footer: {
        Text(copy("settings.account.deleteBody"))
      }
      ProblemRow(attempt.problem)
    } submit: {
      SubmitButton(
        copy("settings.account.deleteConfirm"), color: .red, isRunning: attempt.isRunning
      ) {
        Task {
          await attempt.run(copy) {
            try await store.deleteAccount(password: hasPassword ? typed : nil)
          }
        }
      }
      .disabled(hasPassword ? typed.isEmpty : typed != word)
      .accessibilityIdentifier("confirm-delete")
    }
  }
}

private struct Papers: View {
  @Environment(\.copy) private var copy

  var body: some View {
    Section {
      Link(copy("iphone.settings.privacy"), destination: Build.web.appending(path: "privacy"))
      Link(copy("iphone.settings.terms"), destination: Build.web.appending(path: "terms"))
    } footer: {
      Text(copy("iphone.settings.version", ["version": Build.version]))
        .frame(maxWidth: .infinity)
        .padding(.top, 8)
    }
  }
}
