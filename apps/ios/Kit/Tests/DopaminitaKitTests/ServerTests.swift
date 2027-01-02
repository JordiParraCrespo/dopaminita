import DopaminitaFakes
import DopaminitaKit
import Foundation
import Testing

#if canImport(FoundationNetworking)
  import FoundationNetworking
#endif

@Suite("Talking to the server")
struct ServerTests {
  @Test("signing in keeps the token, and everything after it goes with it")
  func signIn() async throws {
    let phone = Phone(isSignedIn: false)
    #expect(!phone.server.isSignedIn)
    #expect(try await phone.server.signIn(email: "ada@example.com", password: "right-one") == .done)
    #expect(phone.server.isSignedIn)
    #expect(try await phone.server.lock().ownerId == owner)
  }

  @Test("a wrong password keeps nothing and says so")
  func wrongPassword() async {
    let phone = Phone(isSignedIn: false)
    await #expect(throws: Failure.refused(.init(code: "INVALID_EMAIL_OR_PASSWORD"))) {
      try await phone.server.signIn(email: "ada@example.com", password: "wrong")
    }
    #expect(!phone.server.isSignedIn)
  }

  @Test("an account with two steps is asked for its code, and only then signed in")
  func twoSteps() async throws {
    let phone = Phone(isSignedIn: false, code: "123456")
    guard
      case .needsCode(let challenge) = try await phone.server.signIn(
        email: "ada@example.com", password: "right-one")
    else {
      Issue.record("It did not ask for a code")
      return
    }
    #expect(!phone.server.isSignedIn)
    await #expect(throws: Failure.refused(.init(code: "INVALID_CODE"))) {
      try await phone.server.signIn(code: "000000", isSpare: false, for: challenge)
    }
    try await phone.server.signIn(code: "123456", isSpare: false, for: challenge)
    #expect(phone.server.isSignedIn)
  }

  @Test("signing up signs in, with an empty lock")
  func signUp() async throws {
    let phone = Phone(isSignedIn: false)
    try await phone.server.signUp(
      .init(firstName: "Bo", lastName: "Li", email: "bo@example.com", password: "long enough"))
    let lock = try await phone.server.lock()
    #expect(lock.blocks.isEmpty && !lock.lock.isOn)
    #expect(try await phone.server.profile().firstName == "Bo")
  }

  @Test("signing out forgets the token even when nobody hears it")
  func signOut() async {
    let phone = Phone()
    await phone.fake.setDown(true)
    await phone.server.signOut()
    #expect(!phone.server.isSignedIn)
  }

  @Test("a session that ended is told apart from a refusal, and is forgotten")
  func expired() async {
    let phone = Phone()
    await phone.fake.endSession()
    await #expect(throws: Failure.signedOut) { try await phone.server.lock() }
    #expect(!phone.server.isSignedIn)
  }

  @Test("no network is not a refusal")
  func unreachable() async {
    let phone = Phone()
    await phone.fake.setDown(true)
    await #expect(throws: Failure.unreachable) { try await phone.server.lock() }
    #expect(phone.server.isSignedIn)
  }

  @Test("a page in place of an answer is not read as one")
  func nonsense() async {
    let server = { (status: Int, body: String) in
      Server(
        address: URL(string: "https://dopaminita.example")!,
        transport: Canned(status: status, body: body), tokens: MemoryToken("token"))
    }
    await #expect(throws: Failure.unreadable) { try await server(200, "<html>").lock() }
    await #expect(throws: Failure.unreachable) { try await server(502, "<html>").lock() }
    await #expect(throws: Failure.unreadable) { try await server(404, "<html>").lock() }
  }

  @Test("too many tries are not a wrong password")
  func tooOften() async {
    let server = Server(
      address: URL(string: "https://dopaminita.example")!,
      transport: Canned(status: 429, body: #"{"message":"Too many requests."}"#),
      tokens: MemoryToken())
    await #expect(throws: Failure.refused(Problem(code: "RATE_001"))) {
      try await server.signIn(email: "ada@example.com", password: "correct-horse")
    }
    let said = Copy(.en).text(for: Failure.refused(Problem(code: "RATE_001")))
    #expect(said.contains("Wait a minute"))
  }

  @Test("a service this version has never heard of is still a block")
  func newService() async throws {
    let body = """
      {"ownerId":"1","now":"2027-01-02T12:00:00Z","lock":{"isOn":true,"lockedAt":null,"changesUntil":null},
      "blocks":[{"id":"2","name":"Mastodon","service":"mastodon","domains":["mastodon.social"],
      "onPhone":false,"openUntil":"2027-01-02T12:00:00.250Z","openRequestId":null}],
      "guardians":[{"id":"3","name":"Ana","character":"otto","joinedAt":null,"inviteExpiresAt":null,
      "reach":null,"browsers":[]}],"request":null,"devices":[]}
      """
    let lock = try await Server(
      address: URL(string: "https://dopaminita.example")!,
      transport: Canned(status: 200, body: body),
      tokens: MemoryToken("token")
    ).lock()
    #expect(lock.blocks[0].service == .custom)
    #expect(lock.blocks[0].openUntil == lock.now + 0.25)
    #expect(lock.guardians[0].character.rawValue == "otto")
  }

  @Test("a wrong PIN says how many tries are left, and the last one burns it")
  func pins() async throws {
    let phone = Phone(lock(request: waiting()))
    await phone.fake.approve(mum.id, pin: "1234")
    for left in [4, 3, 2, 1, 0] {
      await #expect(
        throws: Failure.refused(.init(code: "REQUEST_004", attemptsLeft: left))
      ) { try await phone.server.open(id(30), pin: "0000") }
    }
    await #expect(throws: Failure.refused(.init(code: "REQUEST_005"))) {
      try await phone.server.open(id(30), pin: "1234")
    }
    let burned = try await phone.server.lock()
    #expect(burned.state(at: phone.clock.now) == .waiting(["Mum", "Nil"]))

    await phone.fake.approve(mum.id, pin: "5678")
    try await phone.server.open(id(30), pin: "5678")
  }

  @Test("the story comes in pages")
  func pages() async throws {
    let phone = Phone(lock(isOn: false, blocks: []))
    for service in Service.known.prefix(5) {
      phone.clock.advance(1)
      try await phone.server.addBlock(service, name: service.name)
    }
    let first = try await phone.server.activity(limit: 3)
    #expect(first.items.count == 3)
    let second = try await phone.server.activity(before: first.before, limit: 3)
    #expect(second.items.count == 2)
    #expect(second.before == nil)
  }
}

struct Canned: Transport {
  var status: Int
  var body: String

  func carry(_ request: URLRequest) async throws -> (Data, HTTPURLResponse) {
    (
      Data(body.utf8),
      HTTPURLResponse(url: request.url!, statusCode: status, httpVersion: nil, headerFields: nil)!
    )
  }
}
