import DopaminitaKit
import DopaminitaLook
import SwiftUI

/// The bar over the tabs: what the lock is doing, and the next thing to do
/// about it, wherever the person is.
struct LockBar: View {
  @Environment(AppModel.self) private var app
  @Environment(LockStore.self) private var store
  @Environment(\.copy) private var copy

  var body: some View {
    let state = store.state
    Button {
      press(state)
    } label: {
      HStack(spacing: 10) {
        Image(systemName: symbol(state))
          .foregroundStyle(tint(state))
          .contentTransition(.symbolEffect(.replace))
        Text(copy.bar(state))
          .lineLimit(1)
          .minimumScaleFactor(0.8)
          .foregroundStyle(state == .guarding ? .secondary : .primary)
        Spacer(minLength: 8)
        if let until = state.until {
          TimelineView(.seconds) { context in
            Text(countdown(until.timeIntervalSince(store.serverTime(context.date))))
              .monospacedDigit()
              .fontWeight(.semibold)
              .contentTransition(.numericText(countsDown: true))
              .animation(.smooth, value: context.date)
          }
        }
      }
      .font(.callout.weight(.medium))
      .padding(.horizontal, 16)
      .frame(maxHeight: .infinity)
      .contentShape(.rect)
    }
    .buttonStyle(.plain)
    .animation(.smooth, value: state)
    // As tall as the tabs under it, and as they do, it shows itself large to
    // who reads large text and holds a finger on it.
    .dynamicTypeSize(...DynamicTypeSize.xxLarge)
    .accessibilityShowsLargeContentViewer {
      Label(copy.bar(state), systemImage: symbol(state))
    }
    .accessibilityIdentifier("lock-bar")
  }

  private func press(_ state: LockState) {
    if state == .guarding {
      app.sheet = .ask(blockId: nil)
    } else {
      app.place = .chat
    }
  }

  private func symbol(_ state: LockState) -> String {
    switch state {
    case .setup: "wand.and.sparkles"
    case .pin, .guarding: "key.fill"
    case .alone, .open: "lock.open.fill"
    case .waiting: "hourglass"
    case .rules: "slider.horizontal.3"
    }
  }

  private func tint(_ state: LockState) -> Color {
    switch state {
    case .pin, .alone, .open, .rules: .key
    case .setup, .waiting, .guarding: .plush
    }
  }
}
