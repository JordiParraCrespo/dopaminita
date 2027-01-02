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
          Clock(now: now, width: 92).font(.system(.title, design: .rounded, weight: .bold))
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
        Clock(now: now, width: 46).font(.caption.weight(.semibold))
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
        (title, mood, tint, span) = (widgetCopy("iphone.live.over"), .asleep, .plush, nil)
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
    VStack(spacing: 10) {
      HStack(spacing: 14) {
        DopaminitaStill(now.mood, size: 62)
        Text(now.title).font(.headline).lineLimit(2)
        Spacer(minLength: 0)
        Clock(now: now, width: 110).font(.system(.title, design: .rounded, weight: .bold))
      }
      Left(now: now)
    }
    .foregroundStyle(.white)
    .padding(16)
  }
}

/// How long it stays open, or the sign that somebody is thinking about it.
private struct Clock: View {
  let now: Now
  /// A timer takes all the room there is, for the hours it may come to.
  let width: CGFloat

  var body: some View {
    if let span = now.span {
      Text(timerInterval: span, countsDown: true)
        .monospacedDigit()
        .lineLimit(1)
        .minimumScaleFactor(0.6)
        .multilineTextAlignment(.trailing)
        .frame(maxWidth: width, alignment: .trailing)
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
