import DopaminitaKit
import DopaminitaLook
import DopaminitaPhone
import SwiftUI
import WidgetKit

/// What is asleep, and how long something stays open.
struct LockWidget: Widget {
  var body: some WidgetConfiguration {
    StaticConfiguration(kind: "lock", provider: Glances()) { glance in
      GlanceView(glance: glance)
        .environment(\.copy, widgetCopy)
        .environment(\.locale, widgetCopy.locale)
        .containerBackground(for: .widget) { Backdrop(mood: glance.state.mood) }
        .widgetURL(URL(string: glance.state == .guarding ? "dopaminita://ask" : "dopaminita://"))
    }
    .configurationDisplayName("iphone.widget.name")
    .description("iphone.widget.description")
    .supportedFamilies([
      .systemSmall, .systemMedium, .accessoryCircular, .accessoryRectangular, .accessoryInline,
    ])
  }
}

/// What the widget says from one moment on.
struct Glance: TimelineEntry {
  let date: Date
  let state: LockState
  let asleep: [Block]
  /// In this phone's time.
  let until: Date?

  init(_ snapshot: Snapshot?, at date: Date) {
    let now = snapshot?.serverTime(date) ?? date
    self.date = date
    state = snapshot?.lock.state(at: now) ?? .setup
    asleep = snapshot?.lock.lockedBlocks(at: now) ?? []
    until = state.until.flatMap { snapshot?.phoneTime($0) }
  }

  /// For the gallery, before there is anything to show.
  static let sample = Glance(
    Snapshot(
      readAt: Date(),
      lock: Lock(
        ownerId: "", now: Date(), lock: .init(isOn: true),
        blocks: Service.known.prefix(4).map {
          Block(id: $0.rawValue, name: $0.name, service: $0)
        })), at: Date())
}

struct Glances: TimelineProvider {
  func placeholder(in context: Context) -> Glance { .sample }

  func getSnapshot(in context: Context, completion: @escaping (Glance) -> Void) {
    let snapshot = Memory(GroupShelf()).snapshot
    completion(context.isPreview && snapshot == nil ? .sample : Glance(snapshot, at: Date()))
  }

  func getTimeline(in context: Context, completion: @escaping (Timeline<Glance>) -> Void) {
    let now = Date()
    let snapshot = Memory(GroupShelf()).snapshot
    let turns = snapshot.map { snapshot in
      snapshot.lock.stateChanges(after: snapshot.serverTime(now)).map(snapshot.phoneTime)
    }
    let glances = ([now] + (turns ?? [])).map { Glance(snapshot, at: $0) }
    // The app and the watch ask for a new one when something else changes.
    completion(Timeline(entries: glances, policy: .never))
  }
}

private struct Backdrop: View {
  let mood: Mood

  var body: some View {
    ZStack {
      Color(hex: 0x17171A)
      LinearGradient(
        colors: [mood.light[0].opacity(0.55), .clear, mood.light[1].opacity(0.4)],
        startPoint: .topLeading, endPoint: .bottomTrailing)
    }
  }
}

private struct GlanceView: View {
  let glance: Glance
  @Environment(\.widgetFamily) private var family
  @Environment(\.copy) private var copy

  var body: some View {
    switch family {
    case .accessoryInline: Label(inline, systemImage: symbol)
    case .accessoryCircular: circle
    case .accessoryRectangular: rectangle
    case .systemMedium:
      HStack(spacing: 16) {
        words
        if !glance.asleep.isEmpty { tiles }
      }
      .foregroundStyle(.white)
    default: words.foregroundStyle(.white)
    }
  }

  private var symbol: String {
    switch glance.state {
    case .setup: "lock.slash"
    case .pin, .alone: "key.fill"
    case .waiting: "hourglass"
    case .rules: "slider.horizontal.3"
    case .open: "lock.open.fill"
    case .guarding: "lock.fill"
    }
  }

  private var words: some View {
    VStack(alignment: .leading, spacing: 2) {
      DopaminitaStill(glance.state.mood, size: 74)
      Spacer(minLength: 0)
      Text(copy.glance(glance.state))
        .font(.system(.headline, design: .rounded))
        .lineLimit(2)
        .minimumScaleFactor(0.8)
      if let until = glance.until {
        Text(until, style: .timer)
          .font(.system(.title, design: .rounded, weight: .bold))
          .monospacedDigit()
          .foregroundStyle(Color.key)
          .widgetAccentable()
      } else if glance.state == .guarding {
        Text(copy("iphone.home.locked", count: glance.asleep.count))
          .font(.caption)
          .foregroundStyle(.white.opacity(0.65))
      }
    }
    .frame(maxWidth: .infinity, alignment: .leading)
  }

  private var tiles: some View {
    LazyVGrid(columns: Array(repeating: GridItem(.fixed(44), spacing: 10), count: 3), spacing: 10) {
      ForEach(glance.asleep.prefix(6)) { block in
        ServiceTile(block.service, name: block.name, size: 44)
      }
    }
    .fixedSize()
  }

  private var circle: some View {
    ZStack {
      AccessoryWidgetBackground()
      VStack(spacing: 1) {
        Image(systemName: symbol).font(.title3.weight(.semibold))
        if let until = glance.until {
          Text(until, style: .timer)
            .font(.caption2)
            .monospacedDigit()
            .multilineTextAlignment(.center)
        }
      }
    }
    .accessibilityLabel(copy.glance(glance.state))
  }

  private var rectangle: some View {
    VStack(alignment: .leading, spacing: 1) {
      Label(copy.glance(glance.state), systemImage: symbol)
        .font(.headline)
        .lineLimit(1)
        .widgetAccentable()
      if let until = glance.until {
        Text(until, style: .timer).font(.title2.weight(.semibold)).monospacedDigit()
      } else if glance.state == .guarding {
        Text(copy("iphone.home.locked", count: glance.asleep.count))
      }
    }
    .frame(maxWidth: .infinity, alignment: .leading)
  }

  /// One line, without room for a clock that moves.
  private var inline: String {
    guard let until = glance.until else { return copy.glance(glance.state) }
    return copy("iphone.widget.until", ["time": copy.clock(until)])
  }
}
