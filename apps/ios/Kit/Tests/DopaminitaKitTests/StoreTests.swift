import DopaminitaFakes
import DopaminitaKit
import Foundation
import Testing

/// Something else happens while it thinks about whether it may block.
private final class BusyEngine: Engine, @unchecked Sendable {
  var meanwhile: @Sendable () async -> Void = {}

  func protection() async -> Protection {
    await meanwhile()
    return .on
  }

  func shut(_ plan: ShieldPlan) {}
  func wake(at moments: [Date]) {}
  func loosens(_ old: Data, to new: Data) -> Bool { false }
  func count(_ choices: [Data]) -> Int { 0 }
}

@MainActor
@Suite("What the screens show")
struct StoreTests {
  @Test("signed out, a phone still shows what it keeps")
  func signedOut() async {
    let phone = Phone()
    await phone.keeper.look()
    await phone.server.signOut()
    let store = phone.store()
    #expect(store.phase == .signedOut)
    #expect(store.lock?.blocks.count == 2)
  }

  @Test("what was there the last time shows at once, and the rest when it comes")
  func starts() async {
    let phone = Phone()
    #expect(phone.store().phase == .starting)
    await phone.keeper.look()
    let store = phone.store()
    #expect(store.phase == .ready)
    #expect(store.profile == nil)
    await store.look()
    #expect(store.profile?.firstName == "Ada")
    #expect(store.protection == .on)
  }

  @Test("with no server it says so, and keeps showing the lock")
  func away() async {
    let phone = Phone()
    let store = phone.store()
    await store.look()
    await phone.fake.setDown(true)
    await store.look()
    #expect(store.isAway)
    #expect(store.phase == .ready)
    #expect(store.lock != nil)
    await phone.fake.setDown(false)
    await store.look()
    #expect(!store.isAway)
  }

  @Test("another account sees that this phone has other guardians")
  func another() async throws {
    let phone = Phone()
    let store = phone.store()
    await store.look()
    await store.signOut()
    #expect(store.phase == .signedOut)
    try await phone.server.signUp(
      .init(firstName: "Bo", lastName: "Li", email: "bo@example.com", password: "long enough"))
    await store.signedIn()
    #expect(store.phase == .another)
    #expect(store.lock?.ownerId == owner)
  }

  @Test("from asking to open, and locking it early")
  func wholeWay() async throws {
    let phone = Phone()
    let store = phone.store()
    await store.look()

    try await store.ask(.open([id(10)], minutes: 15, reason: "A thread"))
    #expect(store.lock?.request?.isWaiting == true)
    #expect(store.story.first?.type == "request.created")

    await phone.fake.approve(mum.id, pin: "0042")
    await store.look()
    #expect(store.lock?.request?.pins(at: store.serverTime()).count == 1)

    await #expect(throws: Failure.self) { try await store.open(pin: "1111") }
    #expect(store.openings == 0)
    try await store.open(pin: "0042")
    #expect(store.openings == 1)
    let spell = try #require(store.lock?.openSpells(at: store.serverTime()).first)
    #expect(spell.blocks.map(\.name) == ["X"])

    try await store.close(spell)
    #expect(store.lock?.openBlocks(at: store.serverTime()).isEmpty == true)
    #expect(store.story.first?.type == "request.closed")
  }

  @Test("what iOS forgot has to be chosen again")
  func voided() async throws {
    let phone = Phone(lock(blocks: [block(10, .x, onPhone: true), block(11, .reddit)]))
    phone.memory.choices = [id(10): apps("x")]
    let store = phone.store()
    await store.look()
    #expect(store.forgotten.isEmpty)
    await store.voidChoices()
    #expect(store.forgotten.map(\.name) == ["X"])
    #expect(phone.engine.plan.shut.isEmpty)
    try await store.choose(apps("x"), for: id(10))
    #expect(store.forgotten.isEmpty)
    #expect(phone.engine.plan.shut == [apps("x")])
  }

  @Test("when the time of something is up, it is shut and says so with nobody asking")
  func timeIsUp() async {
    let phone = Phone(lock(blocks: [block(10, .x, until: noon + minutes(15), by: id(30))]))
    phone.memory.choices = [id(10): apps("x")]
    let store = phone.store()
    await store.look()
    #expect(store.state == .open(["X"], until: noon + minutes(15)))
    #expect(phone.engine.plan.shut.isEmpty)

    await phone.fake.setDown(true)
    phone.clock.advance(minutes(15))
    let ticking = Task { await store.keepTime() }
    while store.state != .guarding { await Task.yield() }
    ticking.cancel()
    #expect(phone.engine.plan.shut == [apps("x")])
  }

  @Test("a refusal shows what changed in the meantime")
  func refused() async throws {
    let phone = Phone()
    let store = phone.store()
    await store.look()
    _ = try await phone.server.make(.open([id(10)], minutes: 15, reason: ""))
    await #expect(throws: Failure.refused(.init(code: "REQUEST_002"))) {
      try await store.ask(.change(reason: ""))
    }
    #expect(store.lock?.request?.isWaiting == true)
  }

  @Test("the story grows at both ends and repeats nothing")
  func story() async throws {
    let phone = Phone(lock(isOn: false, blocks: []))
    for index in 0..<40 {
      phone.clock.advance(1)
      try await phone.server.addBlock(.custom, name: "\(index)")
    }
    let store = phone.store()
    await store.look()
    #expect(store.story.count == 31 - 1)
    #expect(store.earlier != nil)

    await store.loadEarlier()
    let all = store.story.count
    #expect(all > 40)
    #expect(store.earlier == nil)

    try await store.add(.x, name: "X")
    #expect(store.story.count == all + 1)
    #expect(Set(store.story.map(\.id)).count == store.story.count)
    await store.loadEarlier()
    #expect(store.story.count == all + 1)
  }

  @Test("more apps are always fine, and fewer only with the rules open")
  func choices() async throws {
    let phone = Phone()
    let store = phone.store()
    await store.look()
    try await store.choose(apps("x"), for: id(10))
    #expect(store.chosen == [id(10)])
    try await store.choose(apps("x,pro"), for: id(10))
    await #expect(throws: LockStore.ChoiceProblem.loosens) {
      try await store.choose(apps("calculator"), for: id(10))
    }
    #expect(phone.engine.plan.shut == [apps("x,pro")])

    await phone.fake.change { $0.lock.changesUntil = noon + minutes(15) }
    await store.look()
    try await store.choose(apps("calculator"), for: id(10))
    #expect(phone.engine.plan.shut == [apps("calculator")])
  }

  @Test("more apps than iOS shuts are refused, and what was there stays")
  func tooMany() async throws {
    let phone = Phone()
    let store = phone.store()
    await store.look()
    let many = { (from: Int, to: Int) in apps((from..<to).map(String.init).joined(separator: ",")) }
    try await store.choose(many(0, 30), for: id(10))
    await #expect(throws: LockStore.ChoiceProblem.tooMany) {
      try await store.choose(many(30, 51), for: id(11))
    }
    #expect(store.chosen == [id(10)])
    // The same app twice is one app.
    try await store.choose(many(10, 50), for: id(11))
  }

  @Test("letting apps be deleted again needs the rules open")
  func keepsApps() async {
    let phone = Phone()
    let store = phone.store()
    await store.look()
    #expect(store.keepApps(true))
    #expect(phone.engine.plan.keepsApps)
    #expect(!store.keepApps(false))
    #expect(phone.engine.plan.keepsApps)
    await phone.fake.change { $0.lock.changesUntil = noon + minutes(15) }
    await store.look()
    #expect(store.keepApps(false))
    #expect(!phone.engine.plan.keepsApps)
  }

  @Test("deleting the account leaves nothing behind, and a wrong password leaves everything")
  func deletes() async throws {
    let phone = Phone()
    let store = phone.store()
    await store.look()
    try await store.choose(apps("x"), for: id(10))
    await #expect(throws: Failure.refused(.init(code: "PROFILE_002"))) {
      try await store.deleteAccount(password: "wrong")
    }
    #expect(store.phase == .ready)
    #expect(phone.engine.plan.shut == [apps("x")])

    try await store.deleteAccount(password: "right-one")
    #expect(store.phase == .signedOut)
    #expect(store.lock == nil)
    #expect(phone.engine.plan == .nothing)
    #expect(phone.memory.choices.isEmpty)
  }

  @Test("an account that was deleted on another screen leaves a phone with nothing to keep")
  func deletedElsewhere() async throws {
    let phone = Phone()
    let store = phone.store()
    await store.look()
    try await store.choose(apps("x"), for: id(10))
    store.keepApps(true)

    await phone.fake.leave()
    await store.look()
    #expect(store.phase == .signedOut)
    #expect(store.lock == nil && store.state == .guarding)
    #expect(store.chosen.isEmpty && !store.keepsApps)
    #expect(phone.engine.plan == .nothing)
  }

  @Test("signing out while an answer is on its way stays signed out")
  func signsOutMeanwhile() async {
    let phone = Phone()
    let engine = BusyEngine()
    let store = LockStore(
      server: phone.server, keeper: phone.keeper, memory: phone.memory, engine: engine,
      copy: Copy(.en), clock: { noon })
    await store.look()
    #expect(store.phase == .ready)

    engine.meanwhile = { await store.signOut() }
    await store.look()
    #expect(store.phase == .signedOut)
    #expect(store.profile == nil)
  }

  @Test("what was tapped in front of a locked app is asked for once, and not an hour later")
  func wanted() async {
    let phone = Phone()
    let store = phone.store()
    phone.memory.wanted = .init(blockId: id(10), at: noon)
    #expect(store.takeWanted()?.blockId == id(10))
    #expect(store.takeWanted() == nil)
    phone.memory.wanted = .init(blockId: id(10), at: noon)
    phone.clock.advance(hours(1))
    #expect(store.takeWanted() == nil)
  }
}

@MainActor
@Suite("Typing a PIN")
struct PinPadTests {
  let pad = PinPad(copy: Copy(.en))

  @Test("it is tried once, when it is whole")
  func whole() async {
    var tried: [String] = []
    for text in ["1", "12", "123", "1234"] { await pad.type(text) { tried.append($0) } }
    #expect(tried == ["1234"])
    #expect(pad.digits.isEmpty)
    #expect(pad.problem == nil)
  }

  @Test("a pasted sentence is the PIN in it")
  func pasted() async {
    var tried: [String] = []
    await pad.type("El PIN es 40 71, disfruta 99") { tried.append($0) }
    #expect(tried == ["4071"])
  }

  @Test("a wrong one is cleared, said and shaken")
  func wrong() async {
    await pad.type("1234") { _ in
      throw Failure.refused(.init(code: "REQUEST_004", attemptsLeft: 3))
    }
    #expect(pad.digits.isEmpty)
    #expect(pad.problem == "That is not it. 3 tries left.")
    #expect(pad.misses == 1)
    await pad.type("5") { _ in }
    #expect(pad.problem == nil)
  }

  @Test("a new PIN starts without what was wrong with the last one")
  func start() async {
    await pad.type("1234") { _ in
      throw Failure.refused(.init(code: "REQUEST_004", attemptsLeft: 0))
    }
    #expect(pad.problem == "Too many tries. Ask for a new PIN.")
    pad.start()
    #expect(pad.problem == nil)
  }

  @Test("nothing can be typed while it is tried")
  func trying() async {
    await pad.type("1234") { _ in
      #expect(pad.isTrying)
      await pad.type("999") { _ in Issue.record("It tried twice") }
      #expect(pad.digits == "1234")
    }
    #expect(!pad.isTrying)
  }
}

@MainActor
@Suite("Something on its way")
struct AttemptTests {
  let attempt = Attempt()
  let copy = Copy(.en)

  @Test("says whether it worked, and what went wrong")
  func outcomes() async {
    #expect(await attempt.run(copy) {})
    #expect(!(await attempt.run(copy) { throw Failure.unreachable }))
    #expect(attempt.problem?.contains("connection") == true)
    #expect(!(await attempt.run(copy) { throw LockStore.ChoiceProblem.loosens }))
    #expect(attempt.problem?.contains("change the rules") == true)
    #expect(await attempt.run(copy) {})
    #expect(attempt.problem == nil)
  }

  @Test("a second tap does nothing, and leaving is not a failure")
  func taps() async {
    await attempt.run(copy) {
      #expect(attempt.isRunning)
      #expect(!(await attempt.run(copy) { Issue.record("It ran twice") }))
    }
    #expect(!(await attempt.run(copy) { throw CancellationError() }))
    #expect(attempt.problem == nil)
  }
}
