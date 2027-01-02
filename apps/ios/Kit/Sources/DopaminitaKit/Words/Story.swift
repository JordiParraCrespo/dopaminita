import Foundation

/// One bubble of the chat.
public struct StoryLine: Equatable, Identifiable, Sendable {
  public enum Speaker: Equatable, Sendable {
    case me
    case dopaminita
    case guardian(name: String, character: Plush)
  }

  public var id: String
  public var at: Date
  public var from: Speaker
  public var text: String

  public init(id: String, at: Date, from: Speaker, text: String) {
    self.id = id
    self.at = at
    self.from = from
    self.text = text
  }
}

extension Activity {
  /// What happened, told as the chat it was: what the owner asked is theirs,
  /// what a guardian answered is the guardian's, and Dopaminita tells the rest.
  /// Some things take two lines, and one this version does not know takes none.
  public func told(_ copy: Copy) -> [StoryLine] {
    let names = data.blocks ?? []
    let things = copy.all(names)
    let isChange = data.kind == .change
    let time = copy.span(minutes: isChange ? Limits.changeMinutes : data.minutes ?? 0)
    let guardian = data.guardian ?? copy("lock.story.someone")
    let device = data.device ?? ""

    func me(_ text: String, part: String = "") -> StoryLine {
      StoryLine(id: id + part, at: createdAt, from: .me, text: text)
    }
    func dopaminita(_ text: String, part: String = "") -> StoryLine {
      StoryLine(id: id + part, at: createdAt, from: .dopaminita, text: text)
    }
    func said(_ text: String) -> StoryLine {
      guard let character = data.character else { return dopaminita("\(guardian): \(text)") }
      return StoryLine(
        id: id, at: createdAt, from: .guardian(name: guardian, character: character), text: text)
    }

    switch type {
    case "request.created":
      let ask = me(
        isChange
          ? copy("lock.story.request.createdChange")
          : copy("lock.story.request.created", ["things": things, "time": time]))
      guard let reason = data.reason, !reason.isEmpty else { return [ask] }
      return [ask, me(reason, part: "-why")]
    case "request.nudged": return [me(copy("lock.story.request.nudged"))]
    case "request.cancelled": return [me(copy("lock.story.request.cancelled"))]
    case "request.approved": return [said(copy("lock.story.request.approved"))]
    case "request.declined": return [said(copy.reply(data.message ?? ""))]
    case "request.opened":
      if isChange {
        return [
          dopaminita(
            copy("lock.story.request.openedChange", ["guardian": guardian, "time": time]))
        ]
      }
      let values = ["guardian": guardian, "things": things, "time": time]
      return [
        dopaminita(
          names.count > 1
            ? copy("lock.story.request.openedMany", values)
            : copy("lock.story.request.opened", values))
      ]
    case "request.opened-alone":
      return [
        dopaminita(
          isChange
            ? copy("lock.story.request.openedAloneChange", ["time": time])
            : copy("lock.story.request.openedAlone", ["things": things, "time": time]))
      ]
    case "request.closed":
      return [
        me(
          isChange
            ? copy("lock.open.rulesDone")
            : copy("lock.story.request.closed", ["things": things])),
        dopaminita(copy("lock.story.request.closedReply"), part: "-reply"),
      ]
    case "lock.on": return [dopaminita(copy("lock.story.lock.on"))]
    case "lock.off": return [dopaminita(copy("lock.story.lock.off"))]
    case "block.added": return [dopaminita(copy("lock.story.block.added", ["things": things]))]
    case "block.changed":
      return [dopaminita(copy("lock.story.block.changed", ["things": things]))]
    case "block.removed":
      return [dopaminita(copy("lock.story.block.removed", ["things": things]))]
    case "guardian.joined": return [said(copy("lock.story.guardian.joined"))]
    case "guardian.invited":
      return [dopaminita(copy("lock.story.guardian.invited", ["guardian": guardian]))]
    case "guardian.left":
      return [dopaminita(copy("lock.story.guardian.left", ["guardian": guardian]))]
    case "guardian.removed":
      return [dopaminita(copy("lock.story.guardian.removed", ["guardian": guardian]))]
    case "device.added": return [dopaminita(copy("lock.story.device.added", ["device": device]))]
    case "device.on": return [dopaminita(copy("lock.story.device.on", ["device": device]))]
    case "device.off": return [dopaminita(copy("lock.story.device.off", ["device": device]))]
    case "device.quiet": return [dopaminita(copy("lock.story.device.quiet", ["device": device]))]
    case "device.gone": return [dopaminita(copy("lock.story.device.gone", ["device": device]))]
    default: return []
    }
  }
}
