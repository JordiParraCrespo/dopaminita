import DopaminitaFakes
import DopaminitaKit
import Foundation
import Testing

@Suite("Keeping the lock")
struct KeeperTests {
  @Test("one look puts everything in place")
  func look() async {
    let until = noon + minutes(15)
    let phone = Phone(
      lock(blocks: [block(10, .x, until: until, by: id(30)), block(11, .instagram)]))
    phone.memory.choices = [id(10): apps("x"), id(11): apps("instagram")]

    let look = await phone.keeper.look()

    #expect(look.failure == nil)
    #expect(phone.engine.plan.shut == [apps("instagram")])
    #expect(phone.engine.moments == [until])
    #expect(phone.memory.snapshot?.lock.blocks.count == 2)
  }

  @Test("what was open is shut when its time comes, with no server at all")
  func agree() async {
    let until = noon + minutes(15)
    let phone = Phone(lock(blocks: [block(10, .x, until: until, by: id(30))]))
    phone.memory.choices = [id(10): apps("x")]
    await phone.keeper.look()
    #expect(phone.engine.plan.shut.isEmpty)

    await phone.fake.setDown(true)
    phone.keeper.agree(at: until)
    #expect(phone.engine.plan.shut == [apps("x")])
    #expect(phone.engine.moments.isEmpty)
  }

  @Test("a phone that is wrong about the time wakes at the right moment")
  func wrongClock() async {
    let phone = Phone(lock(blocks: [block(10, .x, until: noon + minutes(15), by: id(30))]))
    // The server answers with its own noon whatever this phone says.
    let clock = Clock(noon + hours(3))
    let keeper = Keeper(
      server: phone.server, memory: phone.memory, engine: phone.engine, teller: phone.teller,
      phone: ThisPhone(name: "iPhone", version: "1"), copy: Copy(.en), clock: { clock.now })
    await keeper.look()
    #expect(phone.engine.moments == [noon + hours(3) + minutes(15)])
    #expect(phone.teller.planned.last?.at == noon + hours(3) + minutes(15))
  }

  @Test("a server that is away, and signing out, open nothing")
  func silence() async {
    let phone = Phone()
    phone.memory.choices = [id(10): apps("x")]
    await phone.keeper.look()
    await phone.fake.setDown(true)
    #expect(await phone.keeper.look().failure == .unreachable)
    #expect(phone.engine.plan.shut == [apps("x")])

    await phone.server.signOut()
    #expect(await phone.keeper.look().failure == .signedOut)
    #expect(phone.engine.plan.shut == [apps("x")])
    #expect(phone.engine.plan.domains.contains("x.com"))
  }

  @Test("another account opens nothing, and is not registered as this phone's owner")
  func another() async throws {
    let phone = Phone()
    phone.memory.choices = [id(10): apps("x")]
    await phone.keeper.look()
    let device = phone.memory.device

    await phone.server.signOut()
    try await phone.server.signUp(
      .init(firstName: "Bo", lastName: "Li", email: "bo@example.com", password: "long enough"))
    let look = await phone.keeper.look()

    #expect(look.readOwnerId != owner)
    #expect(look.snapshot?.lock.ownerId == owner)
    #expect(phone.engine.plan.shut == [apps("x")])
    #expect(phone.memory.choices.keys.sorted() == [id(10)])
    #expect(phone.memory.device == device)
  }

  @Test("deleting the account on another screen opens everything and leaves nothing behind")
  func deleted() async {
    let phone = Phone(
      lock(blocks: [block(10, .x), block(11, .instagram, until: noon + minutes(15), by: id(30))]))
    phone.memory.choices = [id(10): apps("x"), id(11): apps("instagram")]
    phone.memory.keepsApps = true
    await phone.keeper.look()
    #expect(phone.engine.plan.shut == [apps("x")] && phone.engine.plan.keepsApps)
    #expect(!phone.engine.moments.isEmpty && !phone.teller.planned.isEmpty)

    await phone.fake.leave()
    // Nobody can say so yet.
    await phone.fake.setDown(true)
    await phone.keeper.look()
    #expect(phone.engine.plan.shut == [apps("x")])

    await phone.fake.setDown(false)
    let look = await phone.keeper.look()
    #expect(look.failure == .signedOut && look.snapshot == nil)
    #expect(phone.engine.plan == .nothing)
    #expect(phone.engine.moments.isEmpty && phone.teller.planned.isEmpty)
    #expect(phone.memory.snapshot == nil && phone.memory.device == nil)
    #expect(phone.memory.choices.isEmpty && !phone.memory.keepsApps)
  }

  @Test("whoever signs in after an account was deleted gets a phone of their own")
  func next() async throws {
    let phone = Phone()
    phone.memory.choices = [id(10): apps("x")]
    phone.memory.keepsApps = true
    await phone.keeper.look()
    await phone.fake.leave()
    try await phone.server.signUp(
      .init(firstName: "Bo", lastName: "Li", email: "bo@example.com", password: "long enough"))
    let look = await phone.keeper.look()

    #expect(look.snapshot?.lock.ownerId == look.readOwnerId && look.readOwnerId != owner)
    #expect(phone.engine.plan == .nothing)
    #expect(phone.memory.choices.isEmpty && !phone.memory.keepsApps)
    #expect(phone.memory.device?.ownerId == look.readOwnerId)
  }

  @Test("nobody asks whether the account is gone while it answers, or while nothing does")
  func stays() async {
    let phone = Phone()
    await phone.keeper.look()
    await phone.fake.setDown(true)
    await phone.keeper.look()
    #expect(await !phone.fake.calls.contains("GET farewells/:id"))
  }

  @Test("the apps of something that is no longer blocked are forgotten")
  func forgets() async {
    let phone = Phone()
    phone.memory.choices = [id(10): apps("x"), id(99): apps("gone")]
    await phone.keeper.look()
    #expect(phone.memory.choices == [id(10): apps("x")])
  }

  @Test("the server hears once which things have their apps chosen here")
  func chosen() async {
    let phone = Phone()
    phone.memory.choices = [id(10): apps("x")]
    await phone.keeper.look()
    await phone.keeper.look()
    #expect(await phone.fake.lock.blocks.map(\.onPhone) == [true, false])
    #expect(await phone.fake.calls.filter { $0 == "PATCH blocks/:id" }.count == 1)
  }

  @Test("looks that come at once wait for each other")
  func line() async {
    let phone = Phone()
    async let first = phone.keeper.look()
    async let second = phone.keeper.look()
    _ = await (first, second)
    #expect(await phone.fake.calls.filter { $0 == "GET lock" }.count == 2)
    #expect(await phone.fake.calls.filter { $0 == "POST devices" }.count == 1)
  }
}

@Suite("This phone on the list of devices")
struct DeviceTests {
  @Test("it signs up once, and then checks in now and then")
  func checksIn() async {
    let phone = Phone()
    await phone.keeper.look()
    await phone.keeper.look()
    #expect(await phone.fake.lock.devices.map(\.name) == ["iPhone"])
    #expect(await phone.fake.calls.filter { $0.contains("check-in") }.isEmpty)
    phone.clock.advance(minutes(30))
    await phone.keeper.look()
    #expect(await phone.fake.calls.filter { $0.contains("check-in") }.count == 1)
  }

  @Test("losing Screen Time is told at once, and so is getting it back")
  func protection() async {
    let phone = Phone()
    await phone.keeper.look()
    phone.engine.set(.off)
    await phone.keeper.look()
    #expect(await phone.fake.lock.devices[0].state == .off)
    phone.engine.set(.on)
    await phone.keeper.look()
    #expect(await phone.fake.lock.devices[0].state == .on)
  }

  @Test("with what it blocks forgotten, being allowed to is not enough")
  func blank() async {
    let phone = Phone(lock(blocks: [block(10, .x, onPhone: true), block(11, .reddit)]))
    phone.memory.choices = [id(10): apps("x")]
    await phone.keeper.look()
    #expect(await phone.fake.lock.devices[0].state == .on)

    phone.memory.choices = [:]
    await phone.keeper.look()
    #expect(await phone.fake.lock.devices[0].state == .off)

    phone.memory.choices = [id(10): apps("x")]
    await phone.keeper.look()
    #expect(await phone.fake.lock.devices[0].state == .on)
  }

  @Test("before the keys are handed over there is nothing to forget")
  func blankSetup() async {
    let phone = Phone(lock(isOn: false, blocks: [block(10, .x, onPhone: true)]))
    await phone.keeper.look()
    #expect(await phone.fake.lock.devices[0].state == .on)
  }

  @Test("forgotten on another screen, it signs up again with the same name")
  func forgotten() async {
    let phone = Phone()
    await phone.keeper.look()
    await phone.fake.change { $0.devices = [] }
    phone.clock.advance(hours(1))
    await phone.keeper.look()
    #expect(await phone.fake.lock.devices.count == 1)
  }
}

@Suite("What is told while the person is elsewhere")
struct NewsTests {
  @Test("each answer once")
  func once() async {
    let phone = Phone(lock(request: waiting()))
    await phone.fake.approve(mum.id)
    await phone.fake.decline(nilo.id, "breathe")
    await phone.keeper.look()
    await phone.keeper.look()
    #expect(phone.teller.told.map(\.title) == ["Mum said yes", "Nil said no"])
    #expect(phone.teller.told.last?.body == "Take a breath first. You do not need it.")
  }

  @Test("not a PIN that ran out, and not what was answered to an earlier request")
  func stale() async {
    let phone = Phone(lock(request: waiting([yes(mum, until: noon)])))
    phone.memory.told = ["old-request/1/2"]
    await phone.fake.decline(nilo.id, "walk")
    await phone.keeper.look()
    #expect(phone.teller.told.map(\.title) == ["Nil said no"])
    #expect(phone.memory.told.count == 1)
  }

  @Test("when something closes, with a warning if there is time for one")
  func closes() async {
    let phone = Phone(lock(blocks: [block(10, .x, until: noon + minutes(15), by: id(30))]))
    await phone.keeper.look()
    #expect(phone.teller.planned.map(\.title) == ["X closes in 2 minutes", "X is asleep again"])
    #expect(phone.teller.planned.map(\.at) == [noon + minutes(13), noon + minutes(15)])

    phone.clock.advance(minutes(13))
    await phone.keeper.look()
    #expect(phone.teller.planned.map(\.title) == ["X is asleep again"])
  }

  @Test("closing it early takes back what was planned")
  func closedEarly() async throws {
    let phone = Phone(lock(blocks: [block(10, .x, until: noon + minutes(15), by: id(30))]))
    await phone.keeper.look()
    try await phone.server.close(id(30))
    await phone.keeper.look()
    #expect(phone.teller.planned.isEmpty)
  }

  @Test("that a day went by and nobody answered")
  func alone() async {
    let phone = Phone(lock(request: waiting()))
    await phone.keeper.look()
    #expect(phone.teller.planned.map(\.at) == [noon + hours(24)])
  }
}
