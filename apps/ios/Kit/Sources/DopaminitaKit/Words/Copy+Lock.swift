import Foundation

private let minute: TimeInterval = 60
private let hour: TimeInterval = 60 * minute

/// The sentences every screen about a lock builds the same way.
extension Copy {
  /// "X and Instagram"
  public func all(_ names: [String]) -> String {
    names.formatted(.list(type: .and).locale(locale))
  }

  /// "Ana or Bruna"
  public func any(_ names: [String]) -> String {
    names.formatted(.list(type: .or).locale(locale))
  }

  /// "30 minutes", "1 hour"
  public func span(minutes: Int) -> String {
    minutes > 0 && minutes % 60 == 0
      ? self.hours(minutes / 60)
      : self.minutes(minutes)
  }

  /// A long wait, told in the unit it is felt in: "23 hours", "12 minutes".
  public func wait(_ time: TimeInterval) -> String {
    let left = max(minute, time)
    return left > hour
      ? hours(Int((left / hour).rounded(.up)))
      : minutes(Int((left / minute).rounded(.up)))
  }

  private func hours(_ count: Int) -> String {
    let copy = self
    return copy("lock.time.hours", count: count)
  }

  private func minutes(_ count: Int) -> String {
    let copy = self
    return copy("lock.time.minutes", count: count)
  }

  /// "18:42"
  public func clock(_ date: Date) -> String {
    date.formatted(Date.FormatStyle(locale: locale).hour().minute())
  }

  /// "9 January"
  public func day(_ date: Date) -> String {
    date.formatted(Date.FormatStyle(locale: locale).day().month(.wide))
  }

  /// What a guardian said no with: one of the ready answers comes as its name,
  /// so that each side has it in their own language.
  public func reply(_ message: String) -> String {
    let copy = self
    if message.isEmpty { return copy("lock.story.request.declined") }
    return declineReplies.contains(message) ? copy("lock.replies.\(message)") : message
  }

  /// What to write to a guardian about a request, with the page to answer it.
  public func message(about request: Request, url: URL) -> String {
    let copy = self
    if request.kind == .change {
      return copy("lock.request.whatsappTextChange", ["url": url.absoluteString])
    }
    return copy(
      "lock.request.whatsappText",
      [
        "things": all(request.blocks.map(\.name)),
        "time": span(minutes: request.minutes),
        "url": url.absoluteString,
      ])
  }
}

/// `12:34`, or `1:02:03` once it is longer than an hour. Never below zero.
public func countdown(_ time: TimeInterval) -> String {
  let seconds = max(0, Int(time.rounded(.up)))
  let two = { (value: Int) in value < 10 ? "0\(value)" : "\(value)" }
  let (hours, minutes) = (seconds / 3600, seconds % 3600 / 60)
  return hours > 0
    ? "\(hours):\(two(minutes)):\(two(seconds % 60))" : "\(minutes):\(two(seconds % 60))"
}
