import ActivityKit
import DopaminitaKit
import DopaminitaLook
import DopaminitaPhone
import SwiftUI
import WidgetKit

/// A request that waits, or something that is open, on the Lock Screen and in
/// the Dynamic Island.
struct LockLiveActivity: Widget {
  var body: some WidgetConfiguration {
    ActivityConfiguration(for: LockActivity.self) { context in
      OnLockScreen(now: Now(context))
        .environment(\.copy, widgetCopy)
        .activityBackgroundTint(Color(hex: 0x17171A).opacity(0.8))
        .activitySystemActionForegroundColor(.white)
    } dynamicIsland: { context in
      let now = Now(context)
      return DynamicIsland {
        DynamicIslandExpandedRegion(.leading) { DopaminitaStill(now.mood, size: 56) }
        DynamicIslandExpandedRegion(.trailing) {
          Clock(now: now).font(.system(.title, design: .rounded, weight: .bold))
        }
        DynamicIslandExpandedRegion(.center) {
          Text(now.title)
            .font(.headline)
            .lineLimit(2)
            .frame(maxWidth: .infinity, alignment: .leading)
        }
        DynamicIslandExpandedRegion(.bottom) { Left(now: now) }
      } compactLeading: {
        DopaminitaStill(now.mood, size: 24)
      } compactTrailing: {
        Clock(now: now).font(.caption.weight(.semibold)).frame(maxWidth: 46)
      } minimal: {
        DopaminitaStill(now.mood, size: 22)
      }
      .keylineTint(now.tint)
    }
  }
}

/// What it says, which also has to be true when nobody has told it for a while.
private struct Now {
  let title: String
  let mood: Mood
  let tint: Color
  /// While something is open.
  let span: ClosedRange<Date>?

  init(_ context: ActivityViewContext<LockActivity>) {
    switch context.state {
    case .open(let names, let from, let until):
      if context.isStale || until <= Date() {
        (title, mood, tint, span) = (widgetCopy("iphone.live.over"), .asleep, .own, nil)
      } else {
        title = widgetCopy("iphone.bar.open", ["things": names])
        (mood, tint, span) = (.open, .key, min(from, until)...until)
      }
    case .waiting(let text), .pin(let text):
      (title, mood, tint, span) = (text, context.state.mood, .plush, nil)
    }
  }
}

private struct OnLockScreen: View {
  let now: Now

  var body: some View {
    HStack(spacing: 14) {
      DopaminitaStill(now.mood, size: 62)
      VStack(alignment: .leading, spacing: 8) {
        Text(now.title).font(.headline).lineLimit(2)
        Left(now: now)
      }
      Spacer(minLength: 0)
      Clock(now: now).font(.system(.title, design: .rounded, weight: .bold))
    }
    .foregroundStyle(.white)
    .padding(16)
  }
}

/// How long it stays open, or the sign that somebody is thinking about it.
private struct Clock: View {
  let now: Now

  var body: some View {
    if let span = now.span {
      Text(timerInterval: span, countsDown: true)
        .monospacedDigit()
        .multilineTextAlignment(.trailing)
        .foregroundStyle(now.tint)
    } else {
      Image(systemName: now.mood == .asleep ? "lock.fill" : "key.fill").foregroundStyle(now.tint)
    }
  }
}

private struct Left: View {
  let now: Now
  @Environment(\.copy) private var copy

  var body: some View {
    if let span = now.span {
      ProgressView(timerInterval: span, countsDown: true) {
        Text(widgetCopy("iphone.live.left")).font(.caption).foregroundStyle(.secondary)
      } currentValueLabel: {
        EmptyView()
      }
      .tint(now.tint)
    }
  }
}
