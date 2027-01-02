import DopaminitaKit
import DopaminitaLook
import SwiftUI

/// Home: the lock as a chat with who keeps it.
struct ChatScreen: View {
  @Environment(LockStore.self) private var store
  @State private var celebrated: OpenSpell?

  var body: some View {
    ScrollView {
      LazyVStack(alignment: .leading, spacing: 6) {
        Story()
        ChatNow().padding(.top, 8)
      }
      .padding(.horizontal, 16)
      .padding(.bottom, 12)
    }
    .defaultScrollAnchor(.bottom)
    .scrollDismissesKeyboard(.interactively)
    .scrollEdgeEffectStyle(.soft, for: .top)
    .safeAreaBar(edge: .top, spacing: 0) { Portrait(state: store.state) }
    .background { Room(store.state.mood) }
    .onChange(of: store.openings) {
      celebrated = store.lock?.openSpells(at: store.serverTime()).first {
        $0.requestId == store.lock?.request?.id
      }
    }
    .sensoryFeedback(.success, trigger: store.openings)
    .sheet(item: $celebrated) { OpenedSheet(spell: $0) }
  }
}

/// Dopaminita at the top of the chat, and what it is up to.
private struct Portrait: View {
  let state: LockState
  @Environment(LockStore.self) private var store
  @Environment(\.copy) private var copy

  var body: some View {
    VStack(spacing: -14) {
      PlushClip(state.mood, size: 92)
        .background(Color.stage, in: .circle)
        .clipShape(.circle)
      VStack(spacing: 1) {
        Text(copy("common.appName")).font(.subheadline.weight(.semibold))
        Text(store.isAway ? copy("lock.status.offline") : copy.status(state))
          .font(.caption)
          .foregroundStyle(.secondary)
          .contentTransition(.opacity)
      }
      .padding(.horizontal, 18)
      .padding(.vertical, 7)
      .glassEffect(.regular, in: .capsule)
    }
    .padding(.bottom, 8)
    .frame(maxWidth: .infinity)
    .animation(.smooth, value: state)
    .accessibilityElement(children: .combine)
  }
}
