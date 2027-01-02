import DopaminitaKit
import DopaminitaLook
import SwiftUI

/// Everything that happened, as the chat it was. Before the keys are handed
/// over for the first time there is nothing to tell: setting it up is the whole
/// chat.
struct Story: View {
  @Environment(LockStore.self) private var store
  @Environment(\.copy) private var copy
  @State private var isLoading = false

  var body: some View {
    if store.lock?.lock.isOn == true || store.story.contains(where: { $0.type.hasPrefix("lock.") })
    {
      if store.earlier != nil {
        Button(copy("lock.chat.loadEarlier")) {
          Task {
            isLoading = true
            await store.loadEarlier()
            isLoading = false
          }
        }
        .buttonStyle(.glass)
        .controlSize(.small)
        .disabled(isLoading)
        .frame(maxWidth: .infinity)
        .padding(.vertical, 8)
      }
      let lines = store.story.reversed().flatMap { $0.told(copy) }
      ForEach(Array(lines.enumerated()), id: \.element.id) { index, line in
        if startsNewMoment(line.at, after: index > 0 ? lines[index - 1].at : nil) {
          Text(chatTime(line.at))
            .font(.caption2.weight(.medium))
            .foregroundStyle(.secondary)
            .frame(maxWidth: .infinity)
            .padding(.top, 14)
            .padding(.bottom, 4)
        }
        StoryBubble(line: line)
      }
    }
  }

  private func startsNewMoment(_ date: Date, after before: Date?) -> Bool {
    before.map { date.timeIntervalSince($0) > 60 * 60 } ?? true
  }

  private func chatTime(_ date: Date) -> String {
    let style = Date.FormatStyle(locale: copy.locale)
    return Calendar.current.isDateInToday(date)
      ? date.formatted(style.hour().minute())
      : date.formatted(style.weekday(.wide).day().month(.wide).hour().minute())
  }
}

private struct StoryBubble: View {
  let line: StoryLine

  var body: some View {
    switch line.from {
    case .me: Bubble(line.text, isOwn: true)
    case .dopaminita: Bubble(line.text)
    case .guardian(let name, let character):
      HStack(alignment: .bottom, spacing: 8) {
        PlushFace(character, size: 30)
        VStack(alignment: .leading, spacing: 3) {
          Text(name).font(.caption2).foregroundStyle(.secondary).padding(.leading, 14)
          Bubble(line.text)
        }
      }
      .padding(.top, 4)
      .accessibilityElement(children: .combine)
    }
  }
}

struct Bubble: View {
  private let text: String
  private let isOwn: Bool

  init(_ text: String, isOwn: Bool = false) {
    self.text = text
    self.isOwn = isOwn
  }

  var body: some View {
    HStack(spacing: 0) {
      if isOwn { Spacer(minLength: 56) }
      Text(text)
        .padding(.horizontal, 14)
        .padding(.vertical, 10)
        .foregroundStyle(isOwn ? .white : .primary)
        .background(isOwn ? Color.own : .card, in: .rect(cornerRadius: 20))
      if !isOwn { Spacer(minLength: 56) }
    }
  }
}
