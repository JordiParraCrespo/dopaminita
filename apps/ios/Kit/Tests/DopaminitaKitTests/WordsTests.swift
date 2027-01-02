import DopaminitaKit
import Foundation
import Testing

@Suite("The words")
struct WordsTests {
  let en = Copy(.en)
  let es = Copy(.es)

  @Test("fill their holes")
  func holes() {
    #expect(en("iphone.notes.yes", ["name": "Mum"]) == "Mum said yes")
    #expect(es("iphone.notes.yes", ["name": "Mamá"]) == "Mamá ha dicho que sí")
  }

  @Test("know one from many")
  func counts() {
    #expect(en("lock.time.minutes", count: 1) == "1 minute")
    #expect(en("lock.time.minutes", count: 0) == "0 minutes")
    #expect(en("lock.time.minutes", count: 15) == "15 minutes")
    #expect(es("lock.time.hours", count: 1) == "1 hora")
  }

  @Test("a key without words shows itself, and not nothing")
  func missing() { #expect(en("no.such.key") == "no.such.key") }

  @Test("put names in a row as people say them")
  func lists() {
    #expect(en.all([]) == "")
    #expect(en.all(["X"]) == "X")
    #expect(en.all(["X", "Instagram"]) == "X and Instagram")
    #expect(es.all(["X", "Instagram"]) == "X e Instagram")
    #expect(en.any(["Mum", "Nil"]) == "Mum or Nil")
  }

  @Test("tell a time in the unit it is felt in")
  func times() {
    #expect(en.span(minutes: 30) == "30 minutes")
    #expect(en.span(minutes: 60) == "1 hour")
    #expect(en.wait(5) == "1 minute")
    #expect(en.wait(hours(1)) == "60 minutes")
    #expect(en.wait(hours(1) + 1) == "2 hours")
    #expect(en.wait(hours(23.5)) == "24 hours")
  }

  @Test(
    "a countdown never goes below zero",
    arguments: [(-5, "0:00"), (0, "0:00"), (0.2, "0:01"), (754, "12:34"), (3723, "1:02:03")])
  func counting(seconds: Double, text: String) { #expect(countdown(seconds) == text) }

  @Test("the app speaks the first language it knows")
  func language() {
    #expect(Copy.preferred(among: ["ca-ES", "es-ES", "en"]) == .es)
    #expect(Copy.preferred(among: ["fr"]) == .en)
    #expect(Copy.preferred(among: []) == .en)
  }

  @Test("a ready answer is told in the owner's language, and their own words as they are")
  func replies() {
    #expect(es.reply("walk") == "Sal a dar una vuelta y me cuentas.")
    #expect(en.reply("Dinner first!") == "Dinner first!")
    #expect(en.reply("") == "Not now.")
  }

  @Test("what to write to a guardian says what, for how long and where to answer")
  func message() {
    let url = URL(string: "https://dopaminita.example/g/1")!
    #expect(
      en.message(about: waiting(), url: url)
        == "I want to open X for 30 minutes. Will you give me a PIN? https://dopaminita.example/g/1"
    )
    #expect(en.message(about: waiting(kind: .change), url: url).contains("change the rules"))
  }

  @Test("a failure says what to do next")
  func failures() {
    #expect(en.text(for: Failure.unreachable).contains("connection"))
    #expect(
      en.text(for: Failure.refused(.init(code: "REQUEST_004", attemptsLeft: 1)))
        == "That is not it. 1 try left.")
    #expect(
      en.text(for: Failure.refused(.init(code: "REQUEST_004", attemptsLeft: 0)))
        == "Too many tries. Ask for a new PIN.")
    #expect(
      en.text(for: Failure.refused(.init(code: "LOCK_001")))
        == "The rules are locked. Ask a guardian before you change them.")
    #expect(en.text(for: Failure.refused(.init(code: "NEW_999"))).hasPrefix("Something went wrong"))
    #expect(en.text(for: CocoaError(.fileNoSuchFile)).hasPrefix("Something went wrong"))
  }

  @Test("Dopaminita is up to what the lock is")
  func states() {
    func said(_ lock: Lock, at now: Date = noon) -> String { en.status(lock.state(at: now)) }
    #expect(said(lock(isOn: false)) == "is getting ready")
    #expect(said(lock()) == "is on guard")
    #expect(said(lock(request: waiting())) == "is waiting for an answer")
    #expect(said(lock(request: waiting([yes(mum)]))) == "is waiting for the PIN")
    #expect(said(lock(changesUntil: noon + 60)) == "lets you change the rules")
    let open = lock(blocks: [block(10, .x, until: noon + 60, by: id(30)), block(11, .tiktok)])
    #expect(said(open) == "left X open")
    #expect(said(open, at: noon + 60) == "is on guard")
  }

  @Test("the bar says what there is to do")
  func bars() {
    func bar(_ lock: Lock) -> String { en.bar(lock.state(at: noon)) }
    #expect(bar(lock()) == "Ask to open something")
    #expect(bar(lock(request: waiting())) == "Waiting for Mum or Nil")
    #expect(bar(lock(request: waiting([no(nilo)]))) == "Waiting for Mum")
    #expect(bar(lock(request: waiting([yes(mum)]))) == "Type the PIN from Mum")
    #expect(bar(lock(request: waiting(aloneAt: noon))) == "Open it without a PIN")
    // Everybody said no: there is nobody left to wait for by name.
    #expect(bar(lock(request: waiting([no(mum), no(nilo)]))) == "Waiting for a guardian")
  }

  @Test("what opens first to close is what the time is about")
  func soonest() {
    let lock = lock(blocks: [
      block(10, .x, until: noon + 600, by: id(30)),
      block(11, .tiktok, until: noon + 60, by: id(31)),
    ])
    #expect(lock.state(at: noon) == .open(["X", "TikTok"], until: noon + 60))
    #expect(lock.state(at: noon + 60) == .open(["X"], until: noon + 600))
  }
}

@Suite("The story")
struct StoryTests {
  let en = Copy(.en)

  func told(_ type: String, _ data: Activity.Details = .init()) -> [StoryLine] {
    Activity(id: "a", type: type, data: data, createdAt: noon).told(en)
  }

  @Test("what was asked is the owner's, with why under it")
  func asked() {
    let lines = told(
      "request.created", .init(kind: .open, blocks: ["X"], minutes: 30, reason: "Why"))
    #expect(lines.map(\.text) == ["Can I open X for 30 minutes?", "Why"])
    #expect(lines.allSatisfy { $0.from == .me })
    #expect(Set(lines.map(\.id)).count == 2)
    #expect(
      told("request.created", .init(kind: .change, reason: "")).map(\.text) == [
        "Can I change the rules?"
      ])
  }

  @Test("what a guardian said is theirs")
  func answered() {
    let plush = Plush(rawValue: "mar")
    let line = told("request.declined", .init(guardian: "Mum", character: plush, message: "call"))[
      0]
    #expect(line.from == .guardian(name: "Mum", character: plush))
    #expect(line.text == "Call me instead.")
  }

  @Test("a guardian without a plush is quoted by Dopaminita")
  func quoted() {
    #expect(told("request.approved", .init(guardian: "Mum"))[0].text.hasPrefix("Mum: Yes."))
  }

  @Test("one thing opens and several open")
  func opened() {
    let one = told(
      "request.opened", .init(kind: .open, blocks: ["X"], minutes: 15, guardian: "Mum"))
    #expect(one[0].text.contains("X is open for 15 minutes"))
    let two = told(
      "request.opened", .init(kind: .open, blocks: ["X", "TikTok"], minutes: 60, guardian: "Mum"))
    #expect(two[0].text.contains("X and TikTok are open for 1 hour"))
  }

  @Test("something this version has never heard of is left out")
  func unknown() { #expect(told("lock.renamed").isEmpty) }

  @Test("everything the server tells has words")
  func everything() {
    let types = [
      "request.created", "request.nudged", "request.approved", "request.declined",
      "request.opened", "request.opened-alone", "request.closed", "request.cancelled", "lock.on",
      "lock.off", "block.added", "block.changed", "block.removed", "guardian.invited",
      "guardian.joined", "guardian.left", "guardian.removed", "device.added", "device.on",
      "device.off", "device.quiet", "device.gone",
    ]
    for type in types {
      for kind in [Request.Kind.open, .change] {
        for copy in [Copy(.en), Copy(.es)] {
          let data = Activity.Details(
            kind: kind, blocks: ["X"], minutes: 15, guardian: "Mum", device: "iPhone")
          let lines = Activity(id: "a", type: type, data: data, createdAt: noon).told(copy)
          #expect(!lines.isEmpty)
          #expect(lines.allSatisfy { !$0.text.contains("{{") && !$0.text.hasPrefix("lock.") })
        }
      }
    }
  }
}
