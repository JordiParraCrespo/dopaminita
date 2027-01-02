import DopaminitaKit
import DopaminitaLook
import DopaminitaPhone
import SwiftUI

/// A request that waits: who was asked, what they said, and where their PIN goes.
struct RequestCard: View {
  let lock: Lock
  let request: Request
  let now: Date
  @Environment(LockStore.self) private var store
  @Environment(\.copy) private var copy
  /// Outlives the boxes: the last wrong try takes them away, and has to say so.
  @State private var pad: PinPad?
  @State private var nudge = Attempt()
  @State private var cancel = Attempt()
  @State private var alone = Attempt()

  var body: some View {
    let state = lock.state(at: now)
    GlassCard {
      header(state)
      if case .pin = state, let pad { PinField(pad: pad) } else { ProblemNote(pad?.problem) }
      if request.canOpenAlone(at: now) { openAlone }
      VStack(spacing: 12) {
        ForEach(lock.holders) { guardian in
          HolderRow(
            guardian: guardian, request: request,
            answer: request.answers.first { $0.guardianId == guardian.id }, now: now)
        }
      }
      footer
      ProblemNote(nudge.problem ?? cancel.problem ?? alone.problem)
    }
    .onAppear { pad = pad ?? PinPad(copy: copy) }
  }

  private func header(_ state: LockState) -> some View {
    VStack(alignment: .leading, spacing: 2) {
      switch state {
      case .pin(let names):
        Text(copy("lock.request.pinTitle", ["names": copy.any(names)])).font(.headline)
      case .waiting(let names) where !names.isEmpty:
        Text(copy("lock.request.waitingTitle", ["names": copy.any(names)])).font(.headline)
        Text(copy("lock.request.waitingAny", count: names.count))
          .font(.subheadline)
          .foregroundStyle(.secondary)
      default:
        Text(copy("iphone.live.waiting")).font(.headline)
      }
    }
  }

  private var openAlone: some View {
    VStack(alignment: .leading, spacing: 10) {
      Text(copy("lock.request.aloneReady")).font(.subheadline)
      Button(copy("lock.request.aloneButton")) {
        Task { await alone.run(copy) { try await store.open(pin: nil) } }
      }
      .buttonStyle(.glassProminent)
      .disabled(alone.isRunning)
    }
  }

  private var footer: some View {
    VStack(alignment: .leading, spacing: 12) {
      HStack(spacing: 10) {
        let wait = request.nextNudgeAt.map { $0.timeIntervalSince(now) } ?? 0
        Button(
          wait > 0
            ? copy("lock.request.nudgeWait", ["time": countdown(wait)]) : copy("lock.request.nudge")
        ) {
          Task { await nudge.run(copy) { try await store.nudge() } }
        }
        .buttonStyle(.glass)
        .monospacedDigit()
        .disabled(wait > 0 || nudge.isRunning)
        Button(copy("lock.request.cancel")) {
          Task { await cancel.run(copy) { try await store.cancel() } }
        }
        .buttonStyle(.plain)
        .fontWeight(.medium)
        .padding(.horizontal, 10)
        .disabled(cancel.isRunning)
        .accessibilityIdentifier("cancel-request")
      }
      if let aloneAt = request.aloneAt, aloneAt > now {
        Text(copy("lock.request.alone", ["time": copy.wait(aloneAt.timeIntervalSince(now))]))
          .font(.footnote)
          .foregroundStyle(.secondary)
      }
    }
  }
}

/// One guardian, what they said, and a way to write to them.
private struct HolderRow: View {
  let guardian: Guardian
  let request: Request
  let answer: Request.Answer?
  let now: Date
  @Environment(\.copy) private var copy
  @Environment(\.openURL) private var openURL

  var body: some View {
    HStack(spacing: 12) {
      PlushFace(guardian.character, size: 40)
      VStack(alignment: .leading, spacing: 1) {
        Text(guardian.name).font(.callout.weight(.semibold))
        Text(said)
          .font(.footnote)
          .foregroundStyle(hasPin ? AnyShapeStyle(Color.key) : AnyShapeStyle(.secondary))
      }
      Spacer()
      if answer?.answer != .no {
        Button {
          openURL(whatsApp(copy.message(about: request, url: page)))
        } label: {
          Image("glyph-whatsapp").resizable().scaledToFit().frame(width: 20, height: 20)
        }
        .buttonStyle(.glass)
        .buttonBorderShape(.circle)
        .accessibilityLabel(copy("lock.request.whatsapp"))
        .contextMenu {
          ShareLink(item: copy.message(about: request, url: page)) {
            Label(copy("lock.guardians.link.share"), systemImage: "square.and.arrow.up")
          }
        }
      }
    }
    .accessibilityElement(children: .contain)
  }

  private var hasPin: Bool { answer?.hasPin(at: now) == true }

  private var said: String {
    if hasPin { return copy("lock.request.saidYes") }
    if let answer, answer.answer == .no { return copy.reply(answer.message) }
    return guardian.reach == nil ? copy("lock.request.unreachable") : copy("lock.request.asked")
  }

  private var page: URL { Build.web.appending(path: "g/\(guardian.id)") }
}

/// Opens WhatsApp, or its page when it is not installed, with this already written.
func whatsApp(_ text: String) -> URL {
  URL(string: "https://wa.me/")!.appending(queryItems: [URLQueryItem(name: "text", value: text)])
}
