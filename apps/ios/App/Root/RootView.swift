import DopaminitaKit
import DopaminitaLook
import SwiftUI

struct RootView: View {
  @Environment(AppModel.self) private var app
  @Environment(LockStore.self) private var store

  var body: some View {
    Group {
      switch store.phase {
      case .starting: StartingScreen()
      case .signedOut: WelcomeScreen()
      case .another: AnotherAccountScreen()
      case .ready: Tabs()
      }
    }
    .animation(.smooth, value: store.phase)
    .onOpenURL { app.open($0) }
  }
}

/// Nothing is known yet: the first launch after signing in.
private struct StartingScreen: View {
  @Environment(LockStore.self) private var store
  @Environment(\.copy) private var copy

  var body: some View {
    VStack(spacing: 20) {
      PlushClip(.idle, size: 180)
      if store.isAway {
        Text(copy("errors.unreachable"))
          .multilineTextAlignment(.center)
          .foregroundStyle(.secondary)
      } else {
        ProgressView().accessibilityLabel(copy("common.loading"))
      }
    }
    .padding(32)
    .frame(maxWidth: .infinity, maxHeight: .infinity)
    .background { Room(.idle) }
  }
}

/// Somebody else's account does not open what the first one locked.
private struct AnotherAccountScreen: View {
  @Environment(LockStore.self) private var store
  @Environment(\.copy) private var copy

  var body: some View {
    PlushPage(200) { size in
      VStack(spacing: 14) {
        PlushClip(.no, size: size)
        Text(copy("iphone.another.title")).font(.title2.bold())
        Text(copy("iphone.another.body")).foregroundStyle(.secondary)
        Button(copy("settings.signOut")) { Task { await store.signOut() } }
          .buttonStyle(.glass)
          .controlSize(.large)
          .padding(.top, 10)
          .accessibilityIdentifier("another-sign-out")
      }
      .multilineTextAlignment(.center)
      .padding(32)
    }
    .frame(maxWidth: .infinity, maxHeight: .infinity)
    .background { Room(.no) }
  }
}
