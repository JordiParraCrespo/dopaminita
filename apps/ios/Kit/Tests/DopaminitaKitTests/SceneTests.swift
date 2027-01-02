import DopaminitaFakes
import DopaminitaKit
import Foundation
import Testing

@Suite("The scenes the app is looked at with")
struct SceneTests {
  @Test("each one is what it says", arguments: LockScene.allCases, Copy.Language.allCases)
  @MainActor
  func stages(_ scene: LockScene, _ language: Copy.Language) async {
    let store = await store(scene, language)
    switch (scene, store.state) {
    case (.welcome, _): #expect(store.phase == .signedOut)
    case (.another, _): #expect(store.phase == .another)
    case (.setup, .setup), (.ready, .setup), (.guarding, .guarding), (.waiting, .waiting),
      (.pin, .pin), (.open, .open), (.refused, .waiting), (.rules, .rules), (.alone, .alone):
      #expect(store.phase == .ready)
    default: Issue.record("\(scene) is \(store.state)")
    }
    #expect(store.forgotten.isEmpty)
  }

  @Test("the PIN of the scene opens what was asked for")
  @MainActor
  func opens() async throws {
    let store = await store(.pin, .en)
    try await store.open(pin: LockScene.guardiansPin)
    guard case .open(["X"], _) = store.state else {
      Issue.record("It is \(store.state)")
      return
    }
  }

  @Test("the guardians accept and answer by themselves when they are told to")
  @MainActor
  func answers() async throws {
    let fake = FakeServer(
      person: .init(
        profile: .init(id: owner, email: "", firstName: "", lastName: ""), password: ""),
      lock: lock(isOn: false, guardians: []), signedInWith: "token")
    let phone = Server(
      address: URL(string: "https://dopaminita.example")!, transport: fake,
      tokens: MemoryToken("token"))
    await fake.answerAlone(after: 0)
    _ = try await phone.inviteGuardian(name: "Mum", character: Plush.all[0], locale: "en")
    #expect(try await phone.lock().holders.map(\.name) == ["Mum"])
    try await phone.handOver()
    _ = try await phone.make(.open([id(10)], minutes: 15, reason: ""))
    #expect(try await phone.lock().request?.pins(at: Date()).count == 1)
  }

  @Test("its past is a few days of a real one")
  @MainActor
  func past() async {
    let store = await store(.pin, .en)
    let types = store.story.reversed().map(\.type)
    #expect(types.contains("lock.on"))
    #expect(types.suffix(2) == ["request.created", "request.approved"])
    #expect(store.story.map(\.createdAt) == store.story.map(\.createdAt).sorted(by: >))
    #expect(store.story.allSatisfy { $0.createdAt <= Date() })
  }

  @MainActor
  private func store(_ scene: LockScene, _ language: Copy.Language) async -> LockStore {
    let memory = Memory(MemoryShelf())
    let stage = scene.stage(language, for: memory)
    let (engine, copy, server) = (StandInEngine(), Copy(language), stage.server())
    let keeper = Keeper(
      server: server, memory: memory, engine: engine, teller: StandInTeller(),
      phone: ThisPhone(name: "iPhone", version: "1.0.0"), copy: copy, clock: { stage.clock.now })
    let store = LockStore(
      server: server, keeper: keeper, memory: memory, engine: engine, copy: copy,
      clock: { stage.clock.now })
    await store.look()
    return store
  }
}
