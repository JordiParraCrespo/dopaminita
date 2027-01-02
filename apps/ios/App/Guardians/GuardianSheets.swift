import DopaminitaKit
import DopaminitaLook
import SwiftUI
import UniformTypeIdentifiers

struct InviteSheet: View {
  @Environment(AppModel.self) private var app
  @Environment(LockStore.self) private var store
  @Environment(\.copy) private var copy
  @State private var name = ""
  @State private var plush: Plush?
  @State private var language: Copy.Language?
  @State private var attempt = Attempt()

  var body: some View {
    FormSheet(title: copy("lock.guardians.form.title")) {
      // One that nobody has yet, until they pick.
      let plush = plush ?? free
      let language = language ?? copy.language
      GuardianFields(
        name: $name,
        plush: Binding {
          plush
        } set: {
          self.plush = $0
        })
      Section {
        Picker(
          copy("lock.guardians.form.language"),
          selection: Binding {
            language
          } set: {
            self.language = $0
          }
        ) {
          ForEach(Copy.Language.allCases, id: \.self) { language in
            Text(language == .es ? copy("language.es") : copy("language.en")).tag(language)
          }
        }
      }
      ProblemRow(attempt.problem)
    } submit: {
      SubmitButton(
        copy("lock.guardians.form.submit"), isRunning: attempt.isRunning, action: invite
      )
      .disabled(name.trimmingCharacters(in: .whitespaces).isEmpty)
      .accessibilityIdentifier("make-link")
    }
  }

  private func invite() {
    Task {
      var link: InviteLink?
      let name = name.trimmingCharacters(in: .whitespacesAndNewlines)
      let plush = plush ?? free
      await attempt.run(copy) {
        link = try await store.invite(
          name: name, character: plush, locale: language ?? copy.language)
      }
      guard let link else { return }
      // The link is shown this once, so it is also when the lock could not be read after it.
      let invited = Guardian(
        id: link.id, name: name, character: plush, inviteExpiresAt: link.expiresAt)
      app.sheet = .link(store.lock?.guardian(link.id) ?? invited, link)
    }
  }

  private var free: Plush {
    let taken = store.lock?.guardians.map(\.character) ?? []
    return Plush.all.first { !taken.contains($0) } ?? Plush.all[0]
  }
}

struct EditGuardianSheet: View {
  let guardian: Guardian
  @Environment(LockStore.self) private var store
  @Environment(\.copy) private var copy
  @Environment(\.dismiss) private var dismiss
  @State private var name: String
  @State private var plush: Plush
  @State private var attempt = Attempt()

  init(guardian: Guardian) {
    self.guardian = guardian
    _name = State(initialValue: guardian.name)
    _plush = State(initialValue: guardian.character)
  }

  var body: some View {
    FormSheet(title: copy("lock.guardians.form.editTitle", ["name": guardian.name])) {
      GuardianFields(
        name: $name, plush: $plush, footer: copy("lock.guardians.form.editDescription"))
      ProblemRow(attempt.problem)
    } submit: {
      SubmitButton(copy("lock.guardians.form.save"), isRunning: attempt.isRunning) {
        Task {
          let isSaved = await attempt.run(copy) {
            try await store.edit(
              guardian, name: name.trimmingCharacters(in: .whitespacesAndNewlines),
              character: plush)
          }
          if isSaved { dismiss() }
        }
      }
      .disabled(name.trimmingCharacters(in: .whitespaces).isEmpty)
    }
  }
}

/// What a guardian is called, and the plush they look like.
private struct GuardianFields: View {
  @Binding var name: String
  @Binding var plush: Plush
  var footer: String?
  @Environment(\.copy) private var copy

  var body: some View {
    Section(copy("lock.guardians.form.name")) {
      TextField(copy("lock.guardians.form.namePlaceholder"), text: $name)
        .textContentType(.nickname)
        .onChange(of: name) { name = String(name.prefix(40)) }
        .accessibilityIdentifier("guardian-name")
    }
    Section {
      VStack(spacing: 16) {
        PlushClip(plush, size: 130)
        LazyVGrid(columns: Array(repeating: GridItem(.flexible()), count: 4), spacing: 14) {
          ForEach(Plush.all, id: \.self) { one in
            Button {
              plush = one
            } label: {
              PlushFace(one, size: 58)
                .padding(3)
                .overlay {
                  if one == plush { Circle().strokeBorder(Color.own, lineWidth: 3) }
                }
            }
            .buttonStyle(.plain)
            .accessibilityLabel(one.rawValue.capitalized)
            .accessibilityAddTraits(one == plush ? .isSelected : [])
          }
        }
      }
      .frame(maxWidth: .infinity)
      .padding(.vertical, 6)
      .sensoryFeedback(.selection, trigger: plush)
    } header: {
      Text(copy("lock.guardians.form.character"))
    } footer: {
      if let footer { Text(footer) }
    }
  }
}

/// The link that makes somebody a guardian. It is shown once: the server keeps
/// only its fingerprint.
struct LinkSheet: View {
  let guardian: Guardian
  let link: InviteLink
  @Environment(\.copy) private var copy
  @Environment(\.dismiss) private var dismiss
  @Environment(\.openURL) private var openURL
  @Environment(\.dynamicTypeSize) private var textSize
  @State private var isCopied = false
  @ScaledMetric private var height = 590.0

  var body: some View {
    let isNew = !guardian.hasJoined
    let sideBySide =
      textSize.isAccessibilitySize
      ? AnyLayout(VStackLayout(spacing: 10)) : AnyLayout(HStackLayout(spacing: 10))
    PlushPage(170) { size in
      VStack(spacing: 12) {
        PlushClip(guardian.character, gives: true, size: size)
        Text(
          isNew
            ? copy("lock.guardians.link.title", ["name": guardian.name])
            : copy("lock.guardians.link.newTitle", ["name": guardian.name])
        )
        .font(.system(.title2, design: .rounded, weight: .bold))
        Text(
          isNew
            ? copy("lock.guardians.link.body", ["date": copy.day(link.expiresAt)])
            : copy("lock.guardians.link.newBody", ["date": copy.day(link.expiresAt)])
        )
        .foregroundStyle(.secondary)
        GlassEffectContainer(spacing: 10) {
          VStack(spacing: 10) {
            Button {
              openURL(whatsApp(message))
            } label: {
              Label {
                Text(copy("lock.guardians.link.whatsapp"))
              } icon: {
                Image("glyph-whatsapp").resizable().scaledToFit().frame(width: 20, height: 20)
              }
              .frame(maxWidth: .infinity)
            }
            .prominent()
            sideBySide {
              ShareLink(item: message) {
                Label(copy("lock.guardians.link.share"), systemImage: "square.and.arrow.up")
                  .frame(maxWidth: .infinity)
              }
              Button {
                // Somebody's key is no business of the other devices, or of tomorrow.
                UIPasteboard.general.setItems(
                  [[UTType.url.identifier: link.url]],
                  options: [.localOnly: true, .expirationDate: Date(timeIntervalSinceNow: 10 * 60)])
                isCopied = true
              } label: {
                Label(
                  isCopied ? copy("lock.guardians.link.copied") : copy("lock.guardians.link.copy"),
                  systemImage: isCopied ? "checkmark" : "doc.on.doc"
                )
                .frame(maxWidth: .infinity)
                .contentTransition(.symbolEffect(.replace))
              }
              .accessibilityIdentifier("copy-link")
            }
            .buttonStyle(.glass)
            .font(.subheadline.weight(.semibold))
            .lineLimit(1)
            .minimumScaleFactor(0.7)
          }
          .font(.headline)
          .controlSize(.extraLarge)
        }
        .padding(.top, 10)
        if isNew {
          Text(copy("lock.guardians.link.warning")).font(.footnote).foregroundStyle(.secondary)
        }
        Button(copy("lock.guardians.link.done")) { dismiss() }
          .fontWeight(.semibold)
          .padding(.top, 6)
          .accessibilityIdentifier("link-done")
      }
      .multilineTextAlignment(.center)
      .padding(24)
    }
    .presentationDetents([.height(height), .large])
    .sensoryFeedback(.success, trigger: isCopied)
  }

  private var message: String {
    let url = ["url": link.url.absoluteString]
    return guardian.hasJoined
      ? copy("lock.guardians.link.newMessage", url) : copy("lock.guardians.link.message", url)
  }
}
