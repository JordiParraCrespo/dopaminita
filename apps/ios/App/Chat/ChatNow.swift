import DopaminitaKit
import DopaminitaLook
import SwiftUI

/// What is going on right now, under the story of what was.
struct ChatNow: View {
  @Environment(LockStore.self) private var store
  @Environment(\.copy) private var copy

  var body: some View {
    if let lock = store.lock {
      // Every second, for what counts down.
      TimelineView(.periodic(from: .now, by: 1)) { context in
        let now = store.serverTime(context.date)
        GlassEffectContainer(spacing: 14) {
          VStack(spacing: 14) {
            if store.protection == .off, lock.lock.isOn {
              ScreenTimeCard(isLost: true)
            } else if !store.forgotten.isEmpty {
              ChooseAgainCard(blocks: store.forgotten)
            }
            if !lock.lock.isOn {
              SetupCards(lock: lock)
            } else {
              ForEach(lock.openSpells(at: now)) { OpenCard(spell: $0, now: now) }
              if let until = lock.lock.changesUntil, until > now {
                RulesCard(until: until, now: now)
              }
              if let request = lock.request, request.isWaiting {
                RequestCard(lock: lock, request: request, now: now)
              }
            }
          }
        }
        .animation(.smooth, value: lock)
      }
    }
  }
}

/// A card of glass at the end of the chat.
struct GlassCard<Content: View>: View {
  var tint: Color?
  @ViewBuilder let content: Content

  var body: some View {
    VStack(alignment: .leading, spacing: 14) { content }
      .padding(18)
      .frame(maxWidth: .infinity, alignment: .leading)
      .glassEffect(.regular.tint(tint?.opacity(0.18)), in: .rect(cornerRadius: 30))
  }
}

/// What is locked and opens all the same, because this iPhone does not know which apps it is.
private struct ChooseAgainCard: View {
  let blocks: [Block]
  @Environment(AppModel.self) private var app
  @Environment(\.copy) private var copy

  var body: some View {
    GlassCard(tint: .red) {
      HStack(spacing: 14) {
        ServiceTiles(blocks)
        Text(copy("iphone.choose.againTitle")).font(.headline)
      }
      Text(copy("iphone.choose.againBody")).font(.subheadline).foregroundStyle(.secondary)
      Button(copy("iphone.choose.button")) { app.choosing = blocks }
        .buttonStyle(.glassProminent)
        .accessibilityIdentifier("choose-again")
    }
  }
}

/// Something that is open, until when, and a way to end it early.
private struct OpenCard: View {
  let spell: OpenSpell
  let now: Date
  @Environment(LockStore.self) private var store
  @Environment(\.copy) private var copy
  @State private var attempt = Attempt()

  var body: some View {
    let names = ["things": copy.all(spell.blocks.map(\.name))]
    GlassCard(tint: .key) {
      HStack(spacing: 14) {
        ServiceTiles(spell.blocks)
        VStack(alignment: .leading, spacing: 2) {
          Text(
            spell.blocks.count > 1
              ? copy("lock.open.titleMany", names) : copy("lock.open.title", names)
          )
          .font(.headline)
          .lineLimit(1)
          Text(copy("lock.open.left")).font(.subheadline).foregroundStyle(.secondary)
        }
      }
      HStack(alignment: .firstTextBaseline) {
        Countdown(until: spell.until, now: now)
        Spacer()
        Button(copy("lock.open.closeNow")) {
          Task { await attempt.run(copy) { try await store.close(spell) } }
        }
        .buttonStyle(.glassProminent)
        .disabled(attempt.isRunning)
        .accessibilityIdentifier("close-now")
      }
      ProblemNote(attempt.problem)
    }
  }
}

/// The time the guardians gave to change the rules.
private struct RulesCard: View {
  let until: Date
  let now: Date
  @Environment(LockStore.self) private var store
  @Environment(\.copy) private var copy
  @State private var attempt = Attempt()

  var body: some View {
    GlassCard(tint: .key) {
      VStack(alignment: .leading, spacing: 2) {
        Text(copy("lock.open.rulesTitle")).font(.headline)
        Text(copy("lock.open.rulesLeft")).font(.subheadline).foregroundStyle(.secondary)
      }
      HStack(alignment: .firstTextBaseline) {
        Countdown(until: until, now: now)
        Spacer()
        Button(copy("lock.open.rulesDone")) {
          Task { await attempt.run(copy) { try await store.handOver() } }
        }
        .buttonStyle(.glassProminent)
        .disabled(attempt.isRunning)
      }
      ProblemNote(attempt.problem)
    }
  }
}

struct Countdown: View {
  let until: Date
  let now: Date

  var body: some View {
    Text(countdown(until.timeIntervalSince(now)))
      .font(.system(size: 44, weight: .semibold, design: .rounded))
      .monospacedDigit()
      .contentTransition(.numericText(countsDown: true))
      .animation(.smooth, value: now)
  }
}

/// What went wrong, under the button that started it.
struct ProblemNote: View {
  private let text: String?

  init(_ text: String?) { self.text = text }

  var body: some View {
    if let text {
      Text(text)
        .font(.footnote)
        .foregroundStyle(.red)
        .accessibilityIdentifier("problem")
    }
  }
}
