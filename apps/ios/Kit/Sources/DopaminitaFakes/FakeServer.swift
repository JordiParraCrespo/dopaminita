import DopaminitaKit
import Foundation

#if canImport(FoundationNetworking)
  import FoundationNetworking
#endif

/// A Dopaminita server in memory, with the rules of the real one.
///
/// The specs run against it, and so does the app in the simulator, where
/// nothing can be blocked and nobody should need an account.
public actor FakeServer: Transport {
  public struct Person: Sendable {
    public var profile: Profile
    public var password: String
    /// What the authenticator app says, for an account with two steps.
    public var code: String?

    public init(profile: Profile, password: String, code: String? = nil) {
      self.profile = profile
      self.password = password
      self.code = code
    }
  }

  public var lock: Lock
  public private(set) var story: [Activity] = []
  /// Everything it was asked, such as `POST requests/:id/open`.
  public private(set) var calls: [String] = []

  private var person: Person
  private var token: String?
  /// When each account was deleted.
  private var leftAt: [String: Date] = [:]
  private var isDown = false
  /// A PIN each guardian can read out.
  private var pins: [String: String] = [:]
  private var guesses = 0
  /// The device of each installation, which signs up again as itself.
  private var installs: [UUID: String] = [:]
  private var answersAfter: TimeInterval?
  private let clock: @Sendable () -> Date

  public init(
    person: Person, lock: Lock, signedInWith token: String? = nil,
    clock: @escaping @Sendable () -> Date = { Date() }
  ) {
    self.person = person
    self.lock = lock
    self.token = token
    self.clock = clock
  }

  // MARK: What happens away from the phone

  public func change(_ change: @Sendable (inout Lock) -> Void) { change(&lock) }

  public func setDown(_ isDown: Bool) { self.isDown = isDown }

  /// The guardians accept their invitation and say yes by themselves, a while
  /// after they are asked.
  public func answerAlone(after time: TimeInterval) { answersAfter = time }

  private static let inviteLasts: TimeInterval = 7 * 86_400

  private func answerAlone() {
    guard let answersAfter else { return }
    let asked = clock().addingTimeInterval(-answersAfter)
    for guardian in lock.guardians
    where guardian.inviteExpiresAt.map({ $0.addingTimeInterval(-Self.inviteLasts) < asked }) == true
    {
      accept(guardian.id)
    }
    if let request = lock.request, request.isWaiting, request.createdAt < asked,
      request.pins(at: clock()).isEmpty, let guardian = lock.holders.first
    {
      approve(guardian.id)
    }
  }

  public func endSession() { token = nil }

  /// Somebody deletes their account on another screen.
  public func leave() {
    token = nil
    leftAt[person.profile.id] = clock()
  }

  public func accept(_ guardianId: String) {
    guard let index = lock.guardians.firstIndex(where: { $0.id == guardianId }) else { return }
    lock.guardians[index].joinedAt = clock()
    lock.guardians[index].inviteExpiresAt = nil
    lock.guardians[index].reach = .push
    tell("guardian.joined", by: lock.guardians[index])
  }

  public func approve(_ guardianId: String, pin: String = "4271") {
    answer(
      guardianId,
      .init(
        guardianId: guardianId, answer: .yes, answeredAt: clock(),
        pinUntil: clock().addingTimeInterval(600)))
    pins[guardianId] = pin
    if let guardian = lock.guardian(guardianId) { tell("request.approved", by: guardian) }
  }

  public func decline(_ guardianId: String, _ message: String) {
    answer(
      guardianId,
      .init(
        guardianId: guardianId, answer: .no, message: message, answeredAt: clock()))
    lock.request?.aloneAt = nil
    if let guardian = lock.guardian(guardianId) {
      tell("request.declined", by: guardian, message: message)
    }
  }

  private func answer(_ guardianId: String, _ answer: Request.Answer) {
    lock.request?.answers.removeAll { $0.guardianId == guardianId }
    lock.request?.answers.append(answer)
  }

  private func tell(_ type: String, _ data: Activity.Details = .init()) {
    story.insert(
      Activity(id: UUID().uuidString, type: type, data: data, createdAt: clock()), at: 0)
  }

  private func tell(_ type: String, by guardian: Guardian, message: String? = nil) {
    tell(type, .init(guardian: guardian.name, character: guardian.character, message: message))
  }

  // MARK: What the phone asks

  public func carry(_ request: URLRequest) async throws -> (Data, HTTPURLResponse) {
    let url = request.url!
    var ids: [String] = []
    let path = url.pathComponents.dropFirst(url.path().contains("/api/v1") ? 3 : 2).map { part in
      guard UUID(uuidString: part) != nil else { return part }
      ids.append(part)
      return ":id"
    }
    let call = "\(request.httpMethod ?? "GET") \(path.joined(separator: "/"))"
    calls.append(call)
    if isDown { throw URLError(.cannotConnectToHost) }

    let answer: Answer
    if call.contains(" auth/") {
      answer = authenticate(call, request)
    } else if call == "GET farewells/:id" {
      answer = .yes(["leftAt": leftAt[ids[0]]])
    } else if token == nil
      || request.value(forHTTPHeaderField: "Authorization") != "Bearer \(token ?? "")"
    {
      answer = .no(401, "AUTH_001")
    } else {
      answer = route(call, ids, request, url)
    }
    return (
      answer.data,
      HTTPURLResponse(
        url: url, statusCode: answer.status, httpVersion: "HTTP/1.1", headerFields: answer.headers)!
    )
  }

  struct Answer {
    var status: Int
    var data = Data()
    var headers: [String: String] = [:]

    static let done = Answer(status: 204)

    static func yes(_ body: some Encodable, _ status: Int = 200) -> Answer {
      Answer(status: status, data: (try? Wire.encoder().encode(body)) ?? Data())
    }

    static func no(_ status: Int, _ code: String, attemptsLeft: Int? = nil) -> Answer {
      struct Body: Encodable {
        var status: Int
        var code: String
        var attemptsLeft: Int?
      }
      return .yes(Body(status: status, code: code, attemptsLeft: attemptsLeft), status)
    }
  }

  private struct Form: Decodable {
    var email: String?
    var password: String?
    var firstName: String?
    var lastName: String?
    var code: String?
    var name: String?
    var service: Service?
    var domains: [String]?
    var onPhone: Bool?
    var character: Plush?
    var kind: String?
    var blockIds: [String]?
    var minutes: Int?
    var reason: String?
    var pin: String?
    var protection: Protection?
    var installId: UUID?
  }

  private func form(_ request: URLRequest) -> Form {
    (try? Wire.decoder().decode(Form.self, from: request.httpBody ?? Data())) ?? Form()
  }

  private func authenticate(_ call: String, _ request: URLRequest) -> Answer {
    guard request.value(forHTTPHeaderField: "Origin") != nil else {
      return .no(403, "MISSING_OR_NULL_ORIGIN")
    }
    let form = form(request)
    switch call {
    case "POST auth/sign-in/email":
      guard form.email == person.profile.email, form.password == person.password,
        leftAt[person.profile.id] == nil
      else { return .no(401, "INVALID_EMAIL_OR_PASSWORD") }
      guard person.code == nil else {
        var answer = Answer.yes(["twoFactorRedirect": true])
        answer.headers["Set-Cookie"] =
          "better-auth.session_token=; Max-Age=0; Path=/, better-auth.two_factor=abc.def%3D; Max-Age=600; Expires=Sat, 02 Jan 2027 10:00:00 GMT; Path=/; HttpOnly"
        return answer
      }
      return signedIn()
    case "POST auth/two-factor/verify-totp", "POST auth/two-factor/verify-backup-code":
      guard request.value(forHTTPHeaderField: "Cookie") == "better-auth.two_factor=abc.def%3D"
      else { return .no(401, "INVALID_TWO_FACTOR_COOKIE") }
      return form.code == person.code ? signedIn() : .no(401, "INVALID_CODE")
    case "POST auth/sign-up/email":
      guard form.email != person.profile.email else {
        return .no(422, "USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL")
      }
      let id = UUID().uuidString
      person = Person(
        profile: Profile(
          id: id, email: form.email ?? "", firstName: form.firstName ?? "",
          lastName: form.lastName ?? ""), password: form.password ?? "")
      lock = Lock(ownerId: id, now: clock(), lock: .init(isOn: false))
      story = []
      return signedIn()
    case "POST auth/sign-out":
      token = nil
      return .yes(["success": true])
    default:
      return .no(404, "NOT_FOUND")
    }
  }

  private func signedIn() -> Answer {
    let token = UUID().uuidString
    self.token = token
    var answer = Answer.yes(["token": token])
    answer.headers["set-auth-token"] = token
    return answer
  }

  private func route(_ call: String, _ ids: [String], _ request: URLRequest, _ url: URL) -> Answer {
    let form = form(request)
    let id = ids.first ?? ""
    let isLoose = lock.isLoose(at: clock())
    switch call {
    case "GET lock":
      answerAlone()
      lock.now = clock()
      return .yes(lock)
    case "POST lock/hand-over":
      guard lock.canHandOver else { return .no(409, "LOCK_005") }
      if lock.lock.isOn {
        lock.lock.changesUntil = nil
      } else {
        lock.lock = .init(isOn: true, lockedAt: clock())
        tell("lock.on")
      }
      return .done
    case "DELETE lock":
      guard isLoose else { return .no(423, "LOCK_001") }
      lock.lock = .init(isOn: false)
      tell("lock.off")
      return .done
    case "POST blocks":
      let service = form.service ?? .custom
      let name = form.name ?? ""
      guard !lock.blocks.contains(where: { $0.name == name }) else { return .no(409, "LOCK_003") }
      let block = Block(
        id: UUID().uuidString, name: name, service: service,
        domains: service == .custom ? form.domains ?? [] : service.domains)
      lock.blocks.append(block)
      tell("block.added", .init(blocks: [name]))
      return .yes(["id": block.id], 201)
    case "PATCH blocks/:id": return editBlock(id, form, isLoose: isLoose)
    case "DELETE blocks/:id":
      guard isLoose else { return .no(423, "LOCK_001") }
      lock.blocks.removeAll { $0.id == id }
      return .done
    case "POST guardians":
      guard isLoose else { return .no(423, "LOCK_001") }
      let guardian = Guardian(
        id: UUID().uuidString, name: form.name ?? "",
        character: form.character ?? Plush(rawValue: "bruna"),
        inviteExpiresAt: clock().addingTimeInterval(Self.inviteLasts))
      lock.guardians.append(guardian)
      tell("guardian.invited", by: guardian)
      return .yes(link(guardian), 201)
    case "POST guardians/:id/invite":
      guard isLoose else { return .no(423, "LOCK_001") }
      guard let guardian = lock.guardian(id) else { return .no(404, "LOCK_002") }
      return .yes(link(guardian))
    case "PATCH guardians/:id":
      guard let index = lock.guardians.firstIndex(where: { $0.id == id }) else {
        return .no(404, "LOCK_002")
      }
      lock.guardians[index].name = form.name ?? lock.guardians[index].name
      lock.guardians[index].character = form.character ?? lock.guardians[index].character
      return .done
    case "DELETE guardians/:id":
      guard isLoose else { return .no(423, "LOCK_001") }
      lock.guardians.removeAll { $0.id == id }
      return .done
    case "POST requests": return make(form)
    case "POST requests/:id/open": return open(form.pin)
    case "POST requests/:id/nudge":
      lock.request?.nextNudgeAt = clock().addingTimeInterval(600)
      tell("request.nudged")
      return .done
    case "POST requests/:id/cancel":
      lock.request?.status = .cancelled
      tell("request.cancelled")
      return .done
    case "POST requests/:id/close": return close(id)
    case "POST devices":
      if let known = form.installId.flatMap({ installs[$0] }),
        let index = lock.devices.firstIndex(where: { $0.id == known })
      {
        lock.devices[index].state = form.protection == .off ? .off : .on
        lock.devices[index].lastSeenAt = clock()
        return .yes(["id": known, "goodbyeToken": UUID().uuidString])
      }
      let device = Device(
        id: UUID().uuidString, kind: .iphone, name: form.name ?? "",
        state: form.protection == .off ? .off : .on, lastSeenAt: clock())
      lock.devices.append(device)
      if let installId = form.installId { installs[installId] = device.id }
      tell("device.added", .init(device: device.name))
      return .yes(["id": device.id, "goodbyeToken": UUID().uuidString])
    case "POST devices/:id/check-in":
      guard let index = lock.devices.firstIndex(where: { $0.id == id }) else {
        return .no(404, "DEVICE_001")
      }
      lock.devices[index].state = form.protection == .off ? .off : .on
      lock.devices[index].lastSeenAt = clock()
      return .done
    case "DELETE devices/:id":
      lock.devices.removeAll { $0.id == id }
      return .done
    case "GET activity": return page(url)
    case "GET profile": return .yes(person.profile)
    case "DELETE profile":
      guard form.password == person.password else { return .no(400, "PROFILE_002") }
      leave()
      return .done
    default: return .no(404, "NOT_FOUND")
    }
  }

  private func page(_ url: URL) -> Answer {
    let query = URLComponents(url: url, resolvingAgainstBaseURL: false)?.queryItems ?? []
    let value = { (name: String) in query.first { $0.name == name }?.value }
    let limit = value("limit").flatMap(Int.init) ?? 30
    let start =
      value("before").flatMap { before in story.firstIndex { $0.id == before } }.map { $0 + 1 } ?? 0
    let items = Array(story.dropFirst(start).prefix(limit))
    let hasMore = start + items.count < story.count
    return .yes(ActivityPage(items: items, before: hasMore ? items.last?.id : nil))
  }

  private func link(_ guardian: Guardian) -> InviteLink {
    InviteLink(
      id: guardian.id, url: URL(string: "https://dopaminita.example/g/join#\(guardian.name)")!,
      expiresAt: clock().addingTimeInterval(Self.inviteLasts))
  }

  private func editBlock(_ id: String, _ form: Form, isLoose: Bool) -> Answer {
    guard let index = lock.blocks.firstIndex(where: { $0.id == id }) else {
      return .no(404, "LOCK_002")
    }
    let block = lock.blocks[index]
    let loosens =
      (form.name.map { $0 != block.name } ?? false)
      || (form.domains.map { !Set(block.domains).isSubset(of: $0) } ?? false)
      || (block.onPhone && form.onPhone == false)
    guard isLoose || !loosens else { return .no(423, "LOCK_001") }
    lock.blocks[index].name = form.name ?? block.name
    lock.blocks[index].domains = form.domains ?? block.domains
    lock.blocks[index].onPhone = form.onPhone ?? block.onPhone
    return .done
  }

  private func make(_ form: Form) -> Answer {
    guard lock.lock.isOn else { return .no(409, "REQUEST_008") }
    guard lock.request?.isWaiting != true else { return .no(409, "REQUEST_002") }
    let kind = form.kind == "change" ? Request.Kind.change : .open
    let things = lock.blocks.filter { form.blockIds?.contains($0.id) == true }
      .map { Request.Thing(id: $0.id, name: $0.name, service: $0.service) }
    let request = Request(
      id: UUID().uuidString, kind: kind, blocks: things, minutes: form.minutes ?? 15,
      reason: form.reason ?? "", createdAt: clock(),
      aloneAt: clock().addingTimeInterval(86_400), nextNudgeAt: clock().addingTimeInterval(600))
    lock.request = request
    pins = [:]
    guesses = 0
    tell(
      "request.created",
      .init(
        requestId: request.id, kind: kind, blocks: things.map(\.name), minutes: request.minutes,
        reason: request.reason))
    return .yes(["id": request.id], 201)
  }

  private func burnPins() {
    pins = [:]
    guesses = 0
    guard let answers = lock.request?.answers else { return }
    for index in answers.indices { lock.request?.answers[index].pinUntil = nil }
  }

  private func open(_ pin: String?) -> Answer {
    guard let request = lock.request, request.isWaiting else { return .no(409, "REQUEST_003") }
    let now = clock()
    var guardian: Guardian?
    if let pin {
      let valid = request.pins(at: now).filter { pins[$0.guardianId] != nil }
      guard !valid.isEmpty else { return .no(409, "REQUEST_005") }
      guard let right = valid.first(where: { pins[$0.guardianId] == pin }) else {
        guesses += 1
        let left = 5 - guesses
        if left == 0 { burnPins() }
        return .no(403, "REQUEST_004", attemptsLeft: left)
      }
      guardian = lock.guardian(right.guardianId)
    } else {
      guard request.canOpenAlone(at: now) else { return .no(409, "REQUEST_006") }
    }

    let minutes = request.kind == .change ? 15 : request.minutes
    let until = now.addingTimeInterval(TimeInterval(minutes * 60))
    lock.request?.status = .opened
    lock.request?.openedAt = now
    lock.request?.openedBy = pin == nil ? .wait : .pin
    lock.request?.openUntil = until
    if request.kind == .change {
      lock.lock.changesUntil = until
    } else {
      for index in lock.blocks.indices
      where request.blocks.contains(where: { $0.id == lock.blocks[index].id }) {
        lock.blocks[index].openUntil = until
        lock.blocks[index].openRequestId = request.id
      }
    }
    tell(
      pin == nil ? "request.opened-alone" : "request.opened",
      .init(
        requestId: request.id, kind: request.kind, blocks: request.blocks.map(\.name),
        minutes: minutes, guardian: guardian?.name, character: guardian?.character))
    return .done
  }

  private func close(_ id: String) -> Answer {
    let names = lock.blocks.filter { $0.openRequestId == id }.map(\.name)
    for index in lock.blocks.indices where lock.blocks[index].openRequestId == id {
      lock.blocks[index].openUntil = nil
      lock.blocks[index].openRequestId = nil
    }
    lock.request?.openUntil = clock()
    tell("request.closed", .init(requestId: id, kind: .open, blocks: names))
    return .done
  }
}
