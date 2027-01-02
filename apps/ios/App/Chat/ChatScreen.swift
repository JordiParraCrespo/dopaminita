import DopaminitaKit
import DopaminitaLook
import SwiftUI

/// Home: the lock as a chat with who keeps it.
struct ChatScreen: View {
  /// What to scroll to.
  enum Spot { case request, end }

  @Environment(LockStore.self) private var store
  @State private var celebrated: OpenSpell?
  /// Where the portrait is on the screen.
  @State private var header = CGRect.zero

  var body: some View {
    ScrollViewReader { chat in
      ScrollView {
        VStack(alignment: .leading, spacing: 6) {
          Story()
          ChatNow().padding(.top, 8)
        }
        .padding(.horizontal, 16)
        .padding(.bottom, 12)
        .id(Spot.end)
      }
      .defaultScrollAnchor(.bottom)
      .scrollDismissesKeyboard(.interactively)
      .scrollEdgeEffectHidden(true, for: .top)
      .safeAreaPadding(.top, header.height)
      .onChange(of: store.state) {
        withAnimation(.smooth) { chat.scrollTo(Spot.end, anchor: .bottom) }
      }
      .onReceive(keyboard) { _ in
        // The boxes for the PIN are at the top of their card, and on a small
        // phone the rest of it does not fit over the keyboard.
        withAnimation(.smooth) { chat.scrollTo(Spot.request, anchor: .top) }
      }
    }
    .overlay { Room(store.state.mood, downTo: header.maxY) }
    .overlay(alignment: .top) {
      Portrait(state: store.state)
        .onGeometryChange(for: CGRect.self) {
          $0.frame(in: .global)
        } action: {
          header = $0
        }
    }
    .background { Room(store.state.mood) }
    .onChange(of: store.openings) {
      celebrated = store.lock?.openSpells(at: store.serverTime()).first {
        $0.requestId == store.lock?.request?.id
      }
    }
    .sensoryFeedback(.success, trigger: store.openings)
    .sheet(item: $celebrated) { OpenedSheet(spell: $0) }
  }

  private var keyboard: NotificationCenter.Publisher {
    NotificationCenter.default.publisher(for: UIResponder.keyboardDidShowNotification)
  }
}

/// Dopaminita at the top of the chat, and what it is up to.
private struct Portrait: View {
  let state: LockState
  @Environment(LockStore.self) private var store
  @Environment(\.copy) private var copy
  @State private var pokes = 0

  var body: some View {
    VStack(spacing: -14) {
      PlushClip(state.mood, size: 92)
        .keyframeAnimator(initialValue: 1.0, trigger: pokes) { plush, height in
          plush.scaleEffect(x: 2 - height, y: height, anchor: .bottom)
        } keyframes: { _ in
          CubicKeyframe(0.84, duration: 0.1)
          SpringKeyframe(1, duration: 0.6, spring: .bouncy(extraBounce: 0.2))
        }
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
    .padding(.bottom, 20)
    .frame(maxWidth: .infinity)
    .animation(.smooth, value: state)
    // A poke squeezes the plush, and never reaches what is hidden behind it.
    .contentShape(.rect)
    .onTapGesture { pokes += 1 }
    .sensoryFeedback(.impact(flexibility: .soft), trigger: pokes)
    .accessibilityElement(children: .combine)
  }
}
