import Foundation

/// How long before something closes its owner hears of it.
private let heads = TimeInterval(2 * 60)

extension Lock {
  /// The answers to the request that waits, without those that were told and
  /// the PINs that ran out.
  func news(at now: Date, told: [String], _ copy: Copy) -> [Note] {
    guard let request, request.isWaiting else { return [] }
    return request.answers
      .filter { $0.answer == .no || $0.hasPin(at: now) }
      .compactMap { answer in
        let id = newsId(request, answer)
        guard !told.contains(id) else { return nil }
        let name = guardian(answer.guardianId)?.name ?? copy("lock.story.someone")
        return answer.answer == .yes
          ? Note(
            id: id, title: copy("iphone.notes.yes", ["name": name]),
            body: copy("iphone.notes.yesBody", ["name": name]))
          : Note(
            id: id, title: copy("iphone.notes.no", ["name": name]),
            body: copy.reply(answer.message))
      }
  }

  /// What is still worth remembering of what was told: the answers to this request.
  func stillTold(_ told: [String]) -> [String] {
    guard let request else { return [] }
    return told.filter { $0.hasPrefix("\(request.id)/") }
  }

  /// What will happen by itself, told by the phone when it does. In this
  /// phone's time.
  func plannedNotes(at now: Date, lag: TimeInterval, _ copy: Copy) -> [Note] {
    var notes: [Note] = []
    for spell in openSpells(at: now) {
      let values = ["things": copy.all(spell.blocks.map(\.name))]
      let isMany = spell.blocks.count > 1
      if spell.until.timeIntervalSince(now) > heads + 60 {
        notes.append(
          Note(
            id: "\(spell.requestId)/soon",
            title: isMany
              ? copy("iphone.notes.soonMany", values) : copy("iphone.notes.soon", values),
            body: copy("iphone.notes.soonBody"), at: spell.until - heads - lag))
      }
      notes.append(
        Note(
          id: "\(spell.requestId)/shut",
          title: isMany ? copy("iphone.notes.shutMany", values) : copy("iphone.notes.shut", values),
          body: copy("iphone.notes.shutBody"), at: spell.until - lag))
    }
    if let request, request.isWaiting, let aloneAt = request.aloneAt, aloneAt > now {
      notes.append(
        Note(
          id: "\(request.id)/alone", title: copy("iphone.notes.alone"),
          body: copy("lock.request.aloneReady"), at: aloneAt - lag))
    }
    return notes
  }

  private func newsId(_ request: Request, _ answer: Request.Answer) -> String {
    "\(request.id)/\(answer.guardianId)/\(Int(answer.answeredAt.timeIntervalSince1970 * 1000))"
  }
}
