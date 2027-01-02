import DopaminitaKit
import DopaminitaLook
import SwiftUI

/// Getting ready, one question at a time: each shows up once the one before has
/// an answer. Every answer can be changed until the keys are handed over.
struct SetupCards: View {
  let lock: Lock
  @Environment(LockStore.self) private var store
  @Environment(\.copy) private var copy

  var body: some View {
    let step = lock.setupStep(protection: store.protection)
    VStack(alignment: .leading, spacing: 10) {
      Bubble(hello)
      if store.protection == .off { ScreenTimeCard() }
      if step >= .apps {
        Bubble(copy("lock.setup.apps"))
        AppsCard(lock: lock)
      }
      if step >= .guardians {
        Bubble(copy("lock.setup.guardians"))
        GuardiansCard(lock: lock)
      }
      if step >= .handOver {
        Bubble(copy("lock.setup.handOver"))
        HandOverCard(lock: lock)
      }
    }
  }

  private var hello: String {
    guard let name = store.profile?.firstName, !name.isEmpty else {
      return copy("lock.setup.helloBare")
    }
    return copy("lock.setup.hello", ["name": name])
  }
}

/// Without Screen Time nothing can be put to sleep.
struct ScreenTimeCard: View {
  /// It was allowed once, and the guardians think it still is.
  var isLost = false
  @Environment(AppModel.self) private var app
  @Environment(LockStore.self) private var store
  @Environment(\.copy) private var copy
  @State private var isAsking = false
  @State private var problem: String?

  var body: some View {
    GlassCard(tint: isLost ? .red : .own) {
      Label {
        Text(isLost ? copy("iphone.screenTime.offTitle") : copy("iphone.screenTime.title"))
          .font(.headline)
      } icon: {
        Image(systemName: isLost ? "exclamationmark.shield.fill" : "hourglass")
          .foregroundStyle(isLost ? Color.red : .own)
      }
      Text(isLost ? copy("iphone.screenTime.offBody") : copy("iphone.screenTime.body"))
        .font(.subheadline)
        .foregroundStyle(.secondary)
      Button(copy("iphone.screenTime.allow"), action: ask)
        .buttonStyle(.glassProminent)
        .disabled(isAsking)
        .accessibilityIdentifier("allow-screen-time")
      ProblemNote(problem)
    }
  }

  private func ask() {
    Task {
      isAsking = true
      defer { isAsking = false }
      let hadChoices = !store.chosen.isEmpty
      do {
        try await app.access.askForScreenTime()
      } catch {
        problem = copy("iphone.screenTime.denied")
        return
      }
      problem = nil
      // What was chosen before it was switched off means nothing to iOS any
      // more: it has to be chosen again.
      if hadChoices { await store.voidChoices() } else { await store.look() }
      _ = await app.access.askForNotifications()
    }
  }
}

private struct AppsCard: View {
  let lock: Lock
  @Environment(AppModel.self) private var app
  @Environment(LockStore.self) private var store
  @Environment(\.copy) private var copy

  var body: some View {
    GlassCard {
      ForEach(lock.blocks) { block in
        HStack(spacing: 12) {
          ServiceTile(block.service, name: block.name, size: 40)
          Text(block.name).font(.callout.weight(.semibold))
          Spacer()
          if store.chosen.contains(block.id) {
            Label(copy("iphone.choose.here"), systemImage: "checkmark.circle.fill")
              .font(.footnote.weight(.medium))
              .foregroundStyle(.green)
          } else {
            Button(copy("iphone.choose.button")) {
              // The ones after it follow by themselves.
              app.choosing = lock.blocks.drop { $0.id != block.id }
                .filter { !store.chosen.contains($0.id) }
            }
            .buttonStyle(.glass)
            .controlSize(.small)
          }
        }
      }
      Button {
        app.sheet = .addApp
      } label: {
        Label(copy("lock.apps.add"), systemImage: "plus").frame(maxWidth: .infinity)
      }
      .modifier(Prominent(isOn: lock.blocks.isEmpty))
      .controlSize(.large)
      .accessibilityIdentifier("setup-add-app")
    }
  }
}

private struct GuardiansCard: View {
  let lock: Lock
  @Environment(AppModel.self) private var app
  @Environment(\.copy) private var copy

  var body: some View {
    GlassCard {
      ForEach(lock.guardians) { guardian in
        HStack(spacing: 12) {
          PlushFace(guardian.character, size: 40)
          VStack(alignment: .leading, spacing: 1) {
            Text(guardian.name).font(.callout.weight(.semibold))
            Text(
              guardian.hasJoined
                ? copy("lock.devices.ready") : copy("lock.guardians.invited")
            )
            .font(.footnote)
            .foregroundStyle(.secondary)
          }
          Spacer()
          if guardian.hasJoined {
            Image(systemName: "checkmark.circle.fill").foregroundStyle(.green)
          }
        }
        .accessibilityElement(children: .combine)
      }
      Button {
        app.sheet = .invite
      } label: {
        Label(copy("lock.guardians.invite"), systemImage: "person.badge.plus")
          .frame(maxWidth: .infinity)
      }
      .modifier(Prominent(isOn: lock.guardians.isEmpty))
      .controlSize(.large)
      .accessibilityIdentifier("setup-invite")
    }
  }
}

private struct HandOverCard: View {
  let lock: Lock
  @Environment(LockStore.self) private var store
  @Environment(\.copy) private var copy
  @State private var isAsking = false
  @State private var attempt = Attempt()

  var body: some View {
    GlassCard(tint: .key) {
      Button {
        isAsking = true
      } label: {
        Label(copy("lock.setup.handOverButton"), systemImage: "key.fill")
          .frame(maxWidth: .infinity)
      }
      .buttonStyle(.glassProminent)
      .controlSize(.extraLarge)
      .font(.headline)
      .disabled(!lock.canHandOver || attempt.isRunning)
      .accessibilityIdentifier("hand-over")
      if lock.holders.isEmpty {
        Text(copy("lock.setup.missingHolder")).font(.footnote).foregroundStyle(.secondary)
      }
      ProblemNote(attempt.problem)
    }
    .confirmationDialog(
      copy("lock.setup.handOverTitle"), isPresented: $isAsking, titleVisibility: .visible
    ) {
      Button(copy("lock.setup.handOverConfirm")) {
        Task { await attempt.run(copy) { try await store.handOver() } }
      }
    } message: {
      let holders = lock.holders
      Text(
        copy(
          "lock.setup.handOverBody", ["names": copy.all(holders.map(\.name))], count: holders.count)
          + "\n\n" + copy("lock.setup.handOverAlone"))
    }
  }
}

/// The one button to press, or one of several.
private struct Prominent: ViewModifier {
  let isOn: Bool

  func body(content: Content) -> some View {
    if isOn { content.buttonStyle(.glassProminent) } else { content.buttonStyle(.glass) }
  }
}
