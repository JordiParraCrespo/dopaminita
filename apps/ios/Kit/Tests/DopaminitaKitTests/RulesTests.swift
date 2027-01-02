import DopaminitaKit
import Foundation
import Testing

@Suite("The rules of a lock")
struct RulesTests {
  @Test("a thing is open until its time, and shut from that moment on")
  func openUntil() {
    let open = block(10, .x, until: noon)
    #expect(open.isOpen(at: noon - 0.001))
    #expect(!open.isOpen(at: noon))
    #expect(!block(10, .x).isOpen(at: noon))
  }

  @Test("nothing is locked nor open before the keys are handed over")
  func off() {
    let lock = lock(isOn: false, blocks: [block(10, .x, until: noon + 60, by: id(30))])
    #expect(lock.openBlocks(at: noon).isEmpty)
    #expect(lock.lockedBlocks(at: noon).isEmpty)
    #expect(lock.openSpells(at: noon).isEmpty)
    #expect(lock.isLoose(at: noon))
  }

  @Test("the rules are loose only while a guardian lets them be changed")
  func loose() {
    #expect(!lock().isLoose(at: noon))
    #expect(lock(changesUntil: noon + 1).isLoose(at: noon))
    #expect(!lock(changesUntil: noon).isLoose(at: noon))
  }

  @Test("the keys are only handed over with something to lock and somebody to hold them")
  func handOver() {
    #expect(lock(isOn: false).canHandOver)
    #expect(!lock(isOn: false, blocks: []).canHandOver)
    #expect(!lock(isOn: false, guardians: []).canHandOver)
    #expect(!lock(isOn: false, guardians: [invited]).canHandOver)
  }

  @Test("what one request opened ends together, and apart from what another opened")
  func spells() {
    let first = noon + minutes(5)
    let second = noon + minutes(20)
    let lock = lock(blocks: [
      block(10, .x, until: first, by: id(30)),
      block(11, .instagram, until: second, by: id(31)),
      block(12, .youtube, until: first, by: id(30)),
      block(13, .reddit),
    ])
    let spells = lock.openSpells(at: noon)
    #expect(spells.map(\.requestId) == [id(30), id(31)])
    #expect(spells.map { $0.blocks.map(\.name) } == [["X", "YouTube"], ["Instagram"]])
    #expect(lock.changes(after: noon) == [first, second])
    #expect(lock.changes(after: first) == [second])
    #expect(lock.changes(after: second).isEmpty)
    #expect(lock.lockedBlocks(at: first).map(\.name) == ["X", "YouTube", "Reddit"])
  }

  @Test("the end of the time to change the rules is a change too")
  func changesUntil() {
    #expect(lock(changesUntil: noon + 60).changes(after: noon) == [noon + 60])
  }

  @Test("a PIN counts while it works and the request waits")
  func pins() {
    let request = waiting([yes(mum, until: noon + 60), no(nilo)])
    #expect(request.pins(at: noon).map(\.guardianId) == [mum.id])
    #expect(request.pins(at: noon + 60).isEmpty)
    var opened = request
    opened.status = .opened
    #expect(opened.pins(at: noon).isEmpty)
  }

  @Test("it opens alone after a day, unless somebody said no or it is over")
  func alone() {
    let request = waiting(aloneAt: noon)
    #expect(request.canOpenAlone(at: noon))
    #expect(!request.canOpenAlone(at: noon - 1))
    #expect(!waiting(aloneAt: nil).canOpenAlone(at: noon + hours(48)))
    var cancelled = request
    cancelled.status = .cancelled
    #expect(!cancelled.canOpenAlone(at: noon))
  }

  @Test("the guardians are reminded only once in a while")
  func nudge() {
    #expect(waiting().canNudge(at: noon))
    #expect(!waiting(nextNudgeAt: noon + 1).canNudge(at: noon))
    #expect(waiting(nextNudgeAt: noon).canNudge(at: noon))
  }

  @Test("the steps to get ready come one after the other")
  func setup() {
    let empty = lock(isOn: false, blocks: [], guardians: [])
    #expect(empty.setupStep(protection: .off) == .screenTime)
    #expect(empty.setupStep(protection: .on) == .apps)
    #expect(lock(isOn: false, guardians: []).setupStep(protection: .on) == .guardians)
    #expect(lock(isOn: false, guardians: [invited]).setupStep(protection: .on) == .handOver)
    // Set up on the web first: the phone asks for Screen Time apart.
    #expect(lock(isOn: false).setupStep(protection: .off) == .handOver)
  }
}

@Suite("The lock a phone keeps")
struct SettleTests {
  let before = Snapshot(readAt: noon, lock: lock())
  var other: Lock {
    var other = lock(isOn: false, blocks: [])
    other.ownerId = id(2)
    return other
  }

  @Test("silence changes nothing")
  func silence() {
    #expect(settle(before, with: nil, at: noon + hours(100)) == before)
    #expect(settle(nil, with: nil, at: noon) == nil)
  }

  @Test("what the server says takes the place of what was known")
  func reads() {
    let read = lock(isOn: false)
    #expect(settle(before, with: read, at: noon + 5)?.lock == read)
    #expect(settle(nil, with: read, at: noon)?.lock == read)
  }

  @Test("another account does not open what the first one locked")
  func another() {
    #expect(settle(before, with: other, at: noon) == before)
  }

  @Test("another account takes over once the first lock is off, or loose")
  func anotherAfter() {
    let off = Snapshot(readAt: noon, lock: lock(isOn: false))
    #expect(settle(off, with: other, at: noon)?.lock == other)
    let loose = Snapshot(readAt: noon, lock: lock(changesUntil: noon + minutes(15)))
    #expect(settle(loose, with: other, at: noon + minutes(14))?.lock == other)
    #expect(settle(loose, with: other, at: noon + minutes(15)) == loose)
  }

  @Test("the time is the server's, whatever the phone says")
  func lag() {
    // This phone is an hour ahead.
    let snapshot = Snapshot(readAt: noon + hours(1), lock: lock())
    #expect(snapshot.serverTime(noon + hours(1)) == noon)
    #expect(snapshot.phoneTime(noon + minutes(15)) == noon + hours(1) + minutes(15))
  }
}

@Suite("What the phone keeps shut")
struct ShieldPlanTests {
  let choices = [id(10): apps("x"), id(11): apps("instagram"), id(99): apps("gone")]

  @Test("everything that is locked, and nothing that is open")
  func plan() {
    let lock = lock(blocks: [block(10, .x, until: noon + 60, by: id(30)), block(11, .instagram)])
    let plan = lock.shieldPlan(at: noon, choices: choices, keepsApps: false)
    #expect(plan.shut == [apps("instagram")])
    #expect(plan.open == [apps("x")])
    #expect(plan.domains == ["instagram.com"])
    #expect(
      lock.shieldPlan(at: noon + 60, choices: choices, keepsApps: false).shut
        == [apps("x"), apps("instagram")])
  }

  @Test("nothing before the keys are handed over")
  func off() {
    #expect(
      lock(isOn: false).shieldPlan(at: noon, choices: choices, keepsApps: true) == .nothing)
  }

  @Test("a site that two things name stays shut until both are open")
  func sharedSite() {
    var news = block(12, .custom)
    news.domains = ["x.com", "marca.com"]
    let lock = lock(blocks: [block(10, .x, until: noon + 60, by: id(30)), news])
    #expect(
      lock.shieldPlan(at: noon, choices: [:], keepsApps: false).domains == ["x.com", "marca.com"])
  }

  @Test("over what iOS takes, everything keeps its first site")
  func manySites() {
    let blocks = (0..<30).map { number in
      var block = block(100 + number, .custom)
      block.domains = (0..<20).map { "site\($0).of\(number).com" }
      return block
    }
    let domains = lock(blocks: blocks).shieldPlan(at: noon, choices: [:], keepsApps: false).domains
    #expect(domains.count == 50)
    #expect((0..<30).allSatisfy { domains.contains("site0.of\($0).com") })
  }

  @Test("apps may be deleted only while the rules are loose, when that is kept too")
  func keepsApps() {
    #expect(lock().shieldPlan(at: noon, choices: [:], keepsApps: true).keepsApps)
    #expect(!lock().shieldPlan(at: noon, choices: [:], keepsApps: false).keepsApps)
    let loose = lock(changesUntil: noon + 60)
    #expect(!loose.shieldPlan(at: noon, choices: [:], keepsApps: true).keepsApps)
  }
}

@Suite("The name of a site")
struct DomainNameTests {
  @Test(
    "is found in whatever was typed",
    arguments: [
      ("marca.com", "marca.com"), ("https://www.Marca.com/futbol?a=b", "marca.com"),
      ("  news.ycombinator.com ", "news.ycombinator.com"), ("http://a.co:8080/x", "a.co"),
      ("marca.com.", "marca.com"),
    ])
  func found(typed: String, site: String) { #expect(domainName(typed) == site) }

  @Test(
    "is nothing for what is no site",
    arguments: ["", "   ", "marca", "127.0.0.1", "a b.com", "-a.com", "a-.com", "..", "https://"])
  func nothing(typed: String) { #expect(domainName(typed) == nil) }

  @Test("a text with several gives each once, and says which are wrong")
  func several() {
    let found = domainNames("marca.com\nas.com, www.marca.com\nfutbol\n")
    #expect(found.domains == ["marca.com", "as.com"])
    #expect(found.wrong == ["futbol"])
    #expect(domainNames("").domains.isEmpty)
  }
}

@Suite("When a widget has to change what it says")
struct StateChangesTests {
  @Test("nothing changes by itself while it is on guard")
  func still() {
    #expect(lock().stateChanges(after: noon).isEmpty)
  }

  @Test("a PIN that runs out, a day without an answer, and something that closes")
  func turns() {
    let lock = lock(
      blocks: [block(10, .x), block(11, .instagram, until: noon + minutes(20), by: id(31))],
      request: waiting([yes(mum), no(nilo)]))
    #expect(
      lock.stateChanges(after: noon) == [
        noon + minutes(10), noon + minutes(20), noon + hours(24),
      ])
    #expect(lock.stateChanges(after: noon + minutes(20)) == [noon + hours(24)])
  }

  @Test("a request that is over changes nothing any more")
  func over() {
    var request = waiting([yes(mum)])
    request.status = .cancelled
    #expect(lock(request: request).stateChanges(after: noon).isEmpty)
  }
}
