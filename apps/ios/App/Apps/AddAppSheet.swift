import DopaminitaKit
import DopaminitaLook
import SwiftUI

/// Everything that can be put to sleep with one tap, and something else.
struct AddAppSheet: View {
  @Environment(AppModel.self) private var app
  @Environment(LockStore.self) private var store
  @Environment(\.copy) private var copy
  @Environment(\.dismiss) private var dismiss
  @State private var adding: Service?
  @State private var added: [String] = []
  @State private var attempt = Attempt()
  /// Room for a name, however large the text is.
  @ScaledMetric private var column = 96.0

  var body: some View {
    NavigationStack {
      ScrollView {
        VStack(alignment: .leading, spacing: 18) {
          Text(copy("lock.apps.addDescription")).foregroundStyle(.secondary)
          GlassEffectContainer(spacing: 12) {
            LazyVGrid(columns: [GridItem(.adaptive(minimum: column), spacing: 12)], spacing: 12) {
              ForEach(Service.known, id: \.self) { service in tile(service) }
            }
          }
          NavigationLink {
            CustomAppForm { id in finish(with: id) }
          } label: {
            Label(copy("lock.apps.custom"), systemImage: "plus").frame(maxWidth: .infinity)
          }
          .buttonStyle(.glass)
          .controlSize(.large)
          .accessibilityIdentifier("custom-app")
          ProblemNote(attempt.problem)
        }
        .padding(20)
      }
      .navigationTitle(copy("lock.apps.addTitle"))
      .navigationBarTitleDisplayMode(.inline)
      .toolbar {
        ToolbarItem(placement: .confirmationAction) {
          Button(role: .confirm) { finish(with: nil) }.accessibilityIdentifier("added")
        }
      }
    }
    .presentationDetents([.large])
    .onDisappear {
      // Their apps, one after the other, once this is out of the way.
      app.choosing = added.compactMap { id in store.lock?.blocks.first { $0.id == id } }
    }
  }

  private func tile(_ service: Service) -> some View {
    let isThere = store.lock?.blocks.contains { $0.service == service } == true
    return Button {
      Task {
        adding = service
        await attempt.run(copy) {
          added.append(try await store.add(service, name: service.name))
        }
        adding = nil
      }
    } label: {
      VStack(spacing: 8) {
        ServiceTile(service, name: service.name, size: 52)
          .overlay { if adding == service { ProgressView().tint(.white) } }
        Text(service.name).font(.caption.weight(.medium)).lineLimit(1)
      }
      .padding(.vertical, 14)
      .frame(maxWidth: .infinity)
      .overlay(alignment: .topTrailing) {
        if isThere {
          Image(systemName: "checkmark.circle.fill")
            .foregroundStyle(.white, .green)
            .padding(8)
            .transition(.scale.combined(with: .opacity))
        }
      }
      .contentShape(.rect)
    }
    .buttonStyle(.plain)
    .glassEffect(
      .regular.tint(isThere ? .green.opacity(0.25) : nil).interactive(!isThere),
      in: .rect(cornerRadius: 24)
    )
    .animation(.snappy, value: isThere)
    .allowsHitTesting(!isThere && !attempt.isRunning)
    .accessibilityAddTraits(isThere ? .isSelected : [])
    .accessibilityIdentifier("add-\(service.rawValue)")
  }

  private func finish(with id: String?) {
    if let id { added.append(id) }
    dismiss()
  }
}

/// Something without a name of its own here: what it is called, and its sites.
private struct CustomAppForm: View {
  let onDone: (String) -> Void
  @Environment(LockStore.self) private var store
  @Environment(\.copy) private var copy
  @State private var name = ""
  @State private var sites = ""
  @State private var attempt = Attempt()

  var body: some View {
    AppForm(
      name: $name, sites: $sites, submit: copy("lock.apps.save"), attempt: attempt
    ) { domains in
      var id = ""
      let isDone = await attempt.run(copy) {
        id = try await store.add(.custom, name: name, domains: domains)
      }
      if isDone { onDone(id) }
    }
    .navigationTitle(copy("lock.apps.customTitle"))
  }
}

struct EditAppSheet: View {
  let block: Block
  @Environment(LockStore.self) private var store
  @Environment(\.copy) private var copy
  @Environment(\.dismiss) private var dismiss
  @State private var name: String
  @State private var sites: String
  @State private var attempt = Attempt()

  init(block: Block) {
    self.block = block
    _name = State(initialValue: block.name)
    _sites = State(initialValue: block.domains.joined(separator: "\n"))
  }

  var body: some View {
    NavigationStack {
      AppForm(
        name: $name, sites: $sites, submit: copy("lock.apps.saveChanges"), attempt: attempt
      ) { domains in
        if await attempt.run(copy, { try await store.edit(block, name: name, domains: domains) }) {
          dismiss()
        }
      }
      .navigationTitle(copy("lock.apps.editTitle", ["name": block.name]))
      .navigationBarTitleDisplayMode(.inline)
      .toolbar { ToolbarItem(placement: .cancellationAction) { CloseButton() } }
    }
    .presentationDetents([.medium, .large])
  }
}

private struct AppForm: View {
  @Binding var name: String
  @Binding var sites: String
  let submit: String
  let attempt: Attempt
  let onSubmit: ([String]) async -> Void
  @Environment(\.copy) private var copy
  @State private var wrong: String?

  var body: some View {
    Form {
      Section(copy("lock.apps.name")) {
        TextField(copy("lock.apps.namePlaceholder"), text: $name)
          .onChange(of: name) { name = String(name.prefix(60)) }
          .accessibilityIdentifier("app-name")
      }
      Section {
        TextField(copy("lock.apps.sitesPlaceholder"), text: $sites, axis: .vertical)
          .lineLimit(3...10)
          .keyboardType(.URL)
          .textInputAutocapitalization(.never)
          .autocorrectionDisabled()
          .accessibilityIdentifier("app-sites")
      } header: {
        Text(copy("lock.apps.sites"))
      } footer: {
        Text(copy("lock.apps.sitesHint"))
      }
      ProblemRow(wrong ?? attempt.problem)
    }
    .safeAreaBar(edge: .bottom) {
      SubmitButton(submit, isRunning: attempt.isRunning) {
        let found = domainNames(sites)
        wrong = found.wrong.first.map { copy("lock.apps.sitesInvalid", ["site": $0]) }
        if wrong == nil { Task { await onSubmit(found.domains) } }
      }
      .disabled(name.trimmingCharacters(in: .whitespaces).isEmpty)
      .accessibilityIdentifier("save-app")
    }
  }
}
