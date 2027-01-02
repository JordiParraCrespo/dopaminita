import DopaminitaKit
import DopaminitaLook
import SwiftUI

/// What to open, for how long and why: it goes to every guardian at once.
struct AskSheet: View {
  @Environment(LockStore.self) private var store
  @Environment(\.copy) private var copy
  @Environment(\.dismiss) private var dismiss
  @State private var picked: Set<String>
  @State private var isChange = false
  @State private var minutes = Limits.openMinutes[0]
  @State private var reason = ""
  @State private var attempt = Attempt()
  /// Room for a name, however large the text is.
  @ScaledMetric private var column = 92.0

  init(blockId: String?) {
    _picked = State(initialValue: Set([blockId].compactMap(\.self)))
  }

  var body: some View {
    NavigationStack {
      ScrollView {
        VStack(alignment: .leading, spacing: 26) {
          what
          if isChange {
            Text(copy("lock.ask.rulesNote", ["time": copy.span(minutes: Limits.changeMinutes)]))
              .font(.subheadline)
              .foregroundStyle(.secondary)
          } else {
            howLong
          }
          why
          ProblemNote(attempt.problem)
        }
        .padding(20)
      }
      .scrollDismissesKeyboard(.interactively)
      .navigationTitle(copy("lock.ask.button"))
      .navigationBarTitleDisplayMode(.inline)
      .toolbar { ToolbarItem(placement: .cancellationAction) { CloseButton() } }
      .safeAreaBar(edge: .bottom) { send }
    }
    .presentationDetents([.fraction(0.86), .large])
  }

  private var locked: [Block] { store.lock?.lockedBlocks(at: store.serverTime()) ?? [] }

  /// In the order of the list, whatever the order they were tapped in, and
  /// without what opened or left the list since.
  private var wanted: [String] { locked.map(\.id).filter(picked.contains) }

  private var what: some View {
    VStack(alignment: .leading, spacing: 12) {
      Text(copy("lock.ask.what")).font(.headline)
      if locked.isEmpty {
        Text(copy("lock.ask.nothingLocked")).foregroundStyle(.secondary)
      }
      GlassEffectContainer(spacing: 10) {
        LazyVGrid(columns: [GridItem(.adaptive(minimum: column), spacing: 10)], spacing: 10) {
          ForEach(locked) { block in
            Choice(title: block.name, isOn: picked.contains(block.id)) {
              ServiceTile(block.service, name: block.name, size: 46)
            } action: {
              isChange = false
              if picked.remove(block.id) == nil { picked.insert(block.id) }
            }
          }
          Choice(title: copy("lock.ask.rules"), isOn: isChange) {
            Image(systemName: "slider.horizontal.3")
              .font(.title2.weight(.semibold))
              .foregroundStyle(.white)
              .frame(width: 46, height: 46)
              .background(Color.key.gradient, in: .rect(cornerRadius: 11))
          } action: {
            isChange.toggle()
            picked = []
          }
        }
      }
    }
    .sensoryFeedback(.selection, trigger: picked)
  }

  private var howLong: some View {
    VStack(alignment: .leading, spacing: 12) {
      Text(copy("lock.ask.minutes")).font(.headline)
      Picker(copy("lock.ask.minutes"), selection: $minutes) {
        ForEach(Limits.openMinutes, id: \.self) { minutes in
          Text(copy("lock.ask.minutesShort", count: minutes)).tag(minutes)
        }
      }
      .pickerStyle(.segmented)
      .controlSize(.large)
    }
  }

  private var why: some View {
    VStack(alignment: .leading, spacing: 12) {
      Text(copy("lock.ask.why")).font(.headline)
      TextField(copy("lock.ask.whyPlaceholder"), text: $reason, axis: .vertical)
        .lineLimit(2...4)
        .padding(14)
        .background(Color.card, in: .rect(cornerRadius: 20))
        .onChange(of: reason) { reason = String(reason.prefix(280)) }
        .accessibilityIdentifier("reason")
    }
  }

  private var send: some View {
    SubmitButton(copy("lock.ask.send"), isRunning: attempt.isRunning) {
      Task {
        let why = reason.trimmingCharacters(in: .whitespacesAndNewlines)
        let isSent = await attempt.run(copy) {
          try await store.ask(
            isChange ? .change(reason: why) : .open(wanted, minutes: minutes, reason: why))
        }
        if isSent { dismiss() }
      }
    }
    .disabled(wanted.isEmpty && !isChange)
    .accessibilityIdentifier("send-request")
  }
}

/// One of the things to choose from.
private struct Choice<Icon: View>: View {
  let title: String
  let isOn: Bool
  @ViewBuilder let icon: Icon
  let action: () -> Void

  var body: some View {
    Button(action: action) {
      VStack(spacing: 8) {
        icon
        Text(title)
          .font(.caption.weight(.medium))
          .lineLimit(2, reservesSpace: true)
          .multilineTextAlignment(.center)
      }
      .padding(.top, 12)
      .padding(.bottom, 4)
      .padding(.horizontal, 6)
      .frame(maxWidth: .infinity)
      // Within the glass: what lies over it is drawn behind it.
      .overlay(alignment: .topTrailing) {
        if isOn {
          Image(systemName: "checkmark.circle.fill")
            .foregroundStyle(.white, Color.own)
            .padding(8)
            .transition(.scale.combined(with: .opacity))
        }
      }
      .contentShape(.rect)
    }
    .buttonStyle(.plain)
    .glassEffect(
      .regular.tint(isOn ? .own.opacity(0.45) : nil).interactive(), in: .rect(cornerRadius: 22)
    )
    .animation(.snappy, value: isOn)
    .accessibilityAddTraits(isOn ? .isSelected : [])
  }
}
