import DopaminitaFakes
import DopaminitaKit
import Foundation
import Testing

#if canImport(FoundationNetworking)
  import FoundationNetworking
#endif

private let address = ProcessInfo.processInfo.environment["DOPAMINITA_API_URL"].flatMap {
  URL(string: $0)
}

/// The same way again, against an API that is running: what the server in
/// memory believes about the real one is only worth what this says.
@Suite("Against a real server", .enabled(if: address != nil))
struct RealServerTests {
  let server = Server(
    address: address ?? URL(string: "http://localhost")!, transport: NetworkTransport(),
    tokens: MemoryToken())

  @Test("from signing up to opening an app with a guardian's PIN, and deleting it all")
  func wholeWay() async throws {
    let email = "phone-\(UUID().uuidString.lowercased())@example.com"
    try await server.signUp(
      .init(firstName: "Ada", lastName: "Byron", email: email, password: "Long-enough-1"))

    let phone = (
      memory: Memory(MemoryShelf()), engine: StandInEngine(), teller: StandInTeller()
    )
    let keeper = Keeper(
      server: server, memory: phone.memory, engine: phone.engine, teller: phone.teller,
      phone: ThisPhone(name: "iPhone", version: "1.0.0"), copy: Copy(.en))
    let store = await LockStore(
      server: server, keeper: keeper, memory: phone.memory, engine: phone.engine, copy: Copy(.en))
    await store.signedIn()
    #expect(await store.phase == .ready)
    #expect(await store.profile?.email == email)

    // Getting ready.
    let x = try await store.add(.x, name: "X")
    try await store.add(.custom, name: "News", domains: ["marca.com", "www.as.com"])
    try await store.choose(apps("x"), for: x)
    let sites = [["x.com", "twitter.com"], ["marca.com", "as.com"]]
    #expect(await store.lock?.blocks.map(\.domains) == sites)
    #expect(await store.lock?.blocks.map(\.onPhone) == [false, false])
    await store.look()
    #expect(await store.lock?.blocks.map(\.onPhone) == [true, false])
    await #expect(throws: Failure.refused(.init(code: "LOCK_005"))) { try await store.handOver() }

    let link = try await store.invite(name: "Mum", character: Plush(rawValue: "mar"), locale: .es)
    let mum = GuardianBrowser()
    try await mum.accept(link)
    try await store.handOver()
    #expect(await store.lock?.lock.isOn == true)
    #expect(phone.engine.plan.shut == [apps("x")])
    #expect(phone.engine.plan.domains == ["x.com", "marca.com", "twitter.com", "as.com"])

    // What is locked stays locked.
    let block = try #require(await store.lock?.blocks.first)
    await #expect(throws: Failure.refused(.init(code: "LOCK_001"))) {
      try await store.remove(block)
    }
    await #expect(throws: Failure.refused(.init(code: "LOCK_001"))) { try await store.turnOff() }

    // Asking, being told no to a wrong PIN, and opening.
    try await store.ask(.open([x], minutes: 15, reason: "A thread about Lisbon"))
    let request = try #require(await store.lock?.request)
    #expect(request.isWaiting && request.minutes == 15 && request.source == .iphone)
    let alone = try #require(request.aloneAt).timeIntervalSince(request.createdAt)
    #expect(abs(alone - hours(24)) < 5)
    await #expect(throws: Failure.refused(.init(code: "REQUEST_005"))) {
      try await store.open(pin: "1234")
    }
    await #expect(throws: Failure.self) { try await store.nudge() }

    let pin = try await mum.approve(request.id)
    await store.look()
    #expect(await store.lock?.request?.pins(at: store.serverTime()).count == 1)
    #expect(phone.teller.told.map(\.title) == ["Mum said yes"])
    await #expect(throws: Failure.refused(.init(code: "REQUEST_004", attemptsLeft: 4))) {
      try await store.open(pin: pin == "0000" ? "1111" : "0000")
    }
    try await store.open(pin: pin)

    let spell = try #require(await store.lock?.openSpells(at: store.serverTime()).first)
    #expect(spell.blocks.map(\.name) == ["X"])
    #expect(phone.engine.plan.shut.isEmpty)
    #expect(phone.engine.plan.domains == ["marca.com", "as.com"])
    #expect(phone.teller.planned.count == 2)

    try await store.close(spell)
    #expect(phone.engine.plan.shut == [apps("x")])

    // The story of all that has words, and so has the phone on the list.
    let told = await store.story.flatMap { $0.told(Copy(.es)) }
    #expect(told.count >= 10)
    #expect(await store.lock?.devices.map(\.state) == [.on])
    phone.engine.set(.off)
    await store.look()
    await store.look()
    #expect(await store.lock?.devices.map(\.state) == [.off])

    await #expect(throws: Failure.refused(.init(code: "PROFILE_002"))) {
      try await store.deleteAccount(password: "wrong")
    }
    try await store.deleteAccount(password: "Long-enough-1")
    #expect(await store.phase == .signedOut)
    #expect(phone.engine.plan == .nothing)
    await #expect(throws: Failure.refused(.init(code: "INVALID_EMAIL_OR_PASSWORD"))) {
      try await server.signIn(email: email, password: "Long-enough-1")
    }
  }

  @Test("signing out and in again")
  func signsInAgain() async throws {
    let email = "phone-\(UUID().uuidString.lowercased())@example.com"
    try await server.signUp(
      .init(firstName: "Ada", lastName: "Byron", email: email, password: "Long-enough-1"))
    await server.signOut()
    #expect(!server.isSignedIn)
    await #expect(throws: Failure.refused(.init(code: "AUTH_001"))) { try await server.lock() }
    await #expect(throws: Failure.refused(.init(code: "INVALID_EMAIL_OR_PASSWORD"))) {
      try await server.signIn(email: email, password: "Long-enough-2")
    }
    #expect(try await server.signIn(email: email, password: "Long-enough-1") == .done)
    try await server.deleteAccount(password: "Long-enough-1")
  }

  @Test("an account deleted on another screen opens this phone, which is signed out by then")
  func deletedElsewhere() async throws {
    let email = "phone-\(UUID().uuidString.lowercased())@example.com"
    try await server.signUp(
      .init(firstName: "Ada", lastName: "Byron", email: email, password: "Long-enough-1"))
    let (memory, engine) = (Memory(MemoryShelf()), StandInEngine())
    let keeper = Keeper(
      server: server, memory: memory, engine: engine, teller: StandInTeller(),
      phone: ThisPhone(name: "iPhone", version: "1.0.0"), copy: Copy(.en))
    try await server.addBlock(.x, name: "X")
    let link = try await server.inviteGuardian(
      name: "Mum", character: Plush(rawValue: "mar"), locale: "en")
    try await GuardianBrowser().accept(link)
    try await server.handOver()
    await keeper.look()
    #expect(engine.plan.domains == ["x.com", "twitter.com"])

    let screen = Server(
      address: server.address, transport: NetworkTransport(), tokens: MemoryToken())
    #expect(try await screen.signIn(email: email, password: "Long-enough-1") == .done)
    let owner = try await screen.lock().ownerId
    #expect(await !server.hasLeft(owner))
    try await screen.deleteAccount(password: "Long-enough-1")

    // What happens when somebody leaves is told a moment later, to guardians and phones alike.
    for _ in 0..<20 where engine.plan != .nothing {
      #expect(await keeper.look().failure == .signedOut)
      try await Task.sleep(for: .milliseconds(500))
    }
    #expect(engine.plan == .nothing)
    #expect(memory.snapshot == nil)
  }
}

/// A guardian with their own browser, which keeps the cookie that says who they are.
private actor GuardianBrowser {
  private var cookie = ""
  private var id = ""

  func accept(_ link: InviteLink) async throws {
    struct Accepted: Decodable { var guardianId: String }
    let token = link.url.fragment() ?? ""
    let (data, response) = try await send(
      "POST", "invites/accept", ["token": token, "locale": "es"])
    id = try JSONDecoder().decode(Accepted.self, from: data).guardianId
    cookie = response.value(forHTTPHeaderField: "Set-Cookie")?.components(separatedBy: ";")[0] ?? ""
    // Their page opens next, and with it they are the guardian.
    _ = try await send("GET", "guardian/\(id)")
  }

  func approve(_ requestId: String) async throws -> String {
    struct Given: Decodable { var pin: String }
    let (data, _) = try await send("POST", "guardian/\(id)/requests/\(requestId)/approve")
    return try JSONDecoder().decode(Given.self, from: data).pin
  }

  private func send(
    _ method: String, _ path: String, _ body: [String: String]? = nil
  ) async throws -> (Data, HTTPURLResponse) {
    var request = URLRequest(url: address!.appending(path: "api/v1/\(path)"))
    request.httpMethod = method
    request.httpBody = try body.map(JSONEncoder().encode)
    if body != nil { request.setValue("application/json", forHTTPHeaderField: "Content-Type") }
    request.setValue(cookie, forHTTPHeaderField: "Cookie")
    let (data, response) = try await NetworkTransport().carry(request)
    #expect((200..<300).contains(response.statusCode), "\(String(decoding: data, as: UTF8.self))")
    return (data, response)
  }
}
