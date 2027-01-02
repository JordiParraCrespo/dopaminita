import DopaminitaFakes
import DopaminitaKit
import Foundation

/// The server's noon.
let noon = Date(timeIntervalSince1970: 1_798_891_200)

func minutes(_ count: Double) -> TimeInterval { count * 60 }
func hours(_ count: Double) -> TimeInterval { count * 3600 }

func id(_ number: Int) -> String {
  "00000000-0000-4000-8000-" + String(repeating: "0", count: 12 - "\(number)".count) + "\(number)"
}

let owner = id(1)
let mum = Guardian(
  id: id(20), name: "Mum", character: Plush(rawValue: "mar"), joinedAt: noon - hours(200),
  reach: .push)
let nilo = Guardian(
  id: id(21), name: "Nil", character: Plush(rawValue: "nil"), joinedAt: noon - hours(100))
let invited = Guardian(
  id: id(22), name: "Ana", character: Plush(rawValue: "lua"), inviteExpiresAt: noon + hours(20))

func block(
  _ number: Int, _ service: Service, until: Date? = nil, by request: String? = nil,
  onPhone: Bool = false
) -> Block {
  Block(
    id: id(number), name: service.name, service: service, domains: service.domains,
    onPhone: onPhone, openUntil: until, openRequestId: request)
}

func lock(
  isOn: Bool = true, changesUntil: Date? = nil,
  blocks: [Block] = [block(10, .x), block(11, .instagram)],
  guardians: [Guardian] = [mum, nilo], request: Request? = nil, now: Date = noon
) -> Lock {
  Lock(
    ownerId: owner, now: now,
    lock: .init(isOn: isOn, lockedAt: isOn ? noon - hours(48) : nil, changesUntil: changesUntil),
    blocks: blocks, guardians: guardians, request: request)
}

func waiting(
  _ answers: [Request.Answer] = [], kind: Request.Kind = .open, aloneAt: Date? = noon + hours(24),
  nextNudgeAt: Date? = nil
) -> Request {
  Request(
    id: id(30), kind: kind,
    blocks: kind == .open ? [.init(id: id(10), name: "X", service: .x)] : [], minutes: 30,
    reason: "A thread", createdAt: noon, answers: answers, aloneAt: aloneAt,
    nextNudgeAt: nextNudgeAt)
}

func yes(_ guardian: Guardian, until: Date = noon + minutes(10)) -> Request.Answer {
  .init(guardianId: guardian.id, answer: .yes, answeredAt: noon, pinUntil: until)
}

func no(_ guardian: Guardian, _ message: String = "walk") -> Request.Answer {
  .init(guardianId: guardian.id, answer: .no, message: message, answeredAt: noon)
}

/// A clock that only moves when it is told to.
final class Clock: @unchecked Sendable {
  private let lock = NSLock()
  private var time: Date

  init(_ time: Date = noon) { self.time = time }

  var now: Date { lock.withLock { time } }
  func advance(_ by: TimeInterval) { lock.withLock { time += by } }
}

/// A phone with a server of its own, as wired in the app.
struct Phone {
  let clock: Clock
  let fake: FakeServer
  let server: Server
  let memory = Memory(MemoryShelf())
  let engine = StandInEngine()
  let teller = StandInTeller()
  let tokens: MemoryToken
  let keeper: Keeper

  init(_ lock: Lock = lock(), isSignedIn: Bool = true, code: String? = nil) {
    let clock = Clock()
    self.clock = clock
    fake = FakeServer(
      person: .init(
        profile: Profile(
          id: lock.ownerId, email: "ada@example.com", firstName: "Ada", lastName: "Byron"),
        password: "right-one", code: code),
      lock: lock, signedInWith: isSignedIn ? "token" : nil, clock: { clock.now })
    tokens = MemoryToken(isSignedIn ? "token" : nil)
    server = Server(
      address: URL(string: "https://dopaminita.example")!, transport: fake, tokens: tokens)
    keeper = Keeper(
      server: server, memory: memory, engine: engine, teller: teller,
      phone: ThisPhone(name: "iPhone", version: "1.0.0"), copy: Copy(.en), clock: { clock.now })
  }

  @MainActor func store() -> LockStore {
    let clock = clock
    return LockStore(
      server: server, keeper: keeper, memory: memory, engine: engine, copy: Copy(.en),
      clock: { clock.now })
  }
}

func apps(_ names: String) -> Data { Data(names.utf8) }
