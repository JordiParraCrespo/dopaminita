import Foundation

// Every `now` in this file is the server's: see `Snapshot.serverTime`.

extension Block {
  public func isOpen(at now: Date) -> Bool {
    openUntil.map { $0 > now } ?? false
  }
}

extension Guardian {
  public var hasJoined: Bool { joinedAt != nil }

  public func hasOpenInvite(at now: Date) -> Bool {
    inviteExpiresAt.map { $0 > now } ?? false
  }
}

extension Request.Answer {
  public func hasPin(at now: Date) -> Bool {
    pinUntil.map { $0 > now } ?? false
  }
}

extension Request {
  public var isWaiting: Bool { status == .waiting }

  /// The answers of the guardians who have a PIN to read out right now.
  public func pins(at now: Date) -> [Answer] {
    isWaiting ? answers.filter { $0.hasPin(at: now) } : []
  }

  public func canOpenAlone(at now: Date) -> Bool {
    guard isWaiting, let aloneAt else { return false }
    return aloneAt <= now
  }

  public func canNudge(at now: Date) -> Bool {
    guard isWaiting else { return false }
    return nextNudgeAt.map { $0 <= now } ?? true
  }
}

/// What one request left open, and until when.
public struct OpenSpell: Equatable, Identifiable, Sendable {
  public var requestId: String
  public var blocks: [Block]
  public var until: Date

  public var id: String { requestId }
}

extension Lock {
  /// The guardians who accepted, which are the ones who can answer.
  public var holders: [Guardian] { guardians.filter(\.hasJoined) }

  /// What handing over the keys needs.
  public var canHandOver: Bool { !blocks.isEmpty && !holders.isEmpty }

  /// Whether a rule may be loosened: before the keys are handed over, or after a guardian said so.
  public func isLoose(at now: Date) -> Bool {
    !lock.isOn || (lock.changesUntil.map { $0 > now } ?? false)
  }

  public func openBlocks(at now: Date) -> [Block] {
    lock.isOn ? blocks.filter { $0.isOpen(at: now) } : []
  }

  public func lockedBlocks(at now: Date) -> [Block] {
    lock.isOn ? blocks.filter { !$0.isOpen(at: now) } : []
  }

  /// What is open, by the request that opened it: each ends, and can be ended, on its own.
  public func openSpells(at now: Date) -> [OpenSpell] {
    var spells: [OpenSpell] = []
    for block in openBlocks(at: now) {
      guard let requestId = block.openRequestId, let until = block.openUntil else { continue }
      if let index = spells.firstIndex(where: { $0.requestId == requestId }) {
        spells[index].blocks.append(block)
      } else {
        spells.append(OpenSpell(requestId: requestId, blocks: [block], until: until))
      }
    }
    return spells
  }

  /// The moments something changes by itself from here on, soonest first: a
  /// thing that locks again, or the rules.
  public func changes(after now: Date) -> [Date] {
    let ends = [lock.changesUntil] + blocks.map(\.openUntil)
    return Set(ends.compactMap { $0 }.filter { $0 > now }).sorted()
  }

  /// What is locked on a phone and has no apps chosen on this one: because iOS
  /// forgot them, or because this is another iPhone.
  public func forgotten(by chosen: Set<String>) -> [Block] {
    lock.isOn ? blocks.filter { $0.onPhone && !chosen.contains($0.id) } : []
  }

  public func guardian(_ id: String) -> Guardian? {
    guardians.first { $0.id == id }
  }
}
