import DopaminitaKit
import DopaminitaLook
import SwiftUI

/// A sheet with a form in it and a way out.
struct FormSheet<Content: View>: View {
  let title: String
  @ViewBuilder let content: Content
  @Environment(\.dismiss) private var dismiss
  @Environment(\.copy) private var copy

  var body: some View {
    NavigationStack {
      Form { content }
        .navigationTitle(title)
        .navigationBarTitleDisplayMode(.inline)
        .toolbar {
          ToolbarItem(placement: .cancellationAction) {
            Button(role: .close) { dismiss() }
          }
        }
    }
    .presentationDetents([.large])
  }
}

/// What went wrong, in a form. Nothing when nothing did.
struct ProblemRow: View {
  private let text: String?

  init(_ text: String?) { self.text = text }

  var body: some View {
    if let text {
      Section {
        Label(text, systemImage: "exclamationmark.triangle.fill")
          .font(.callout)
          .foregroundStyle(.red)
          .accessibilityIdentifier("problem")
      }
    }
  }
}

/// The one thing a form is for.
struct SubmitButton: View {
  private let title: String
  private let isRunning: Bool
  private let action: () -> Void

  init(_ title: String, isRunning: Bool, action: @escaping () -> Void) {
    self.title = title
    self.isRunning = isRunning
    self.action = action
  }

  var body: some View {
    Button(action: action) {
      ZStack {
        Text(title).opacity(isRunning ? 0 : 1)
        if isRunning { ProgressView() }
      }
      .font(.headline)
      .frame(maxWidth: .infinity)
    }
    .buttonStyle(.glassProminent)
    .controlSize(.extraLarge)
    .listRowInsets(EdgeInsets())
    .listRowBackground(Color.clear)
    .allowsHitTesting(!isRunning)
  }
}

struct EmailField: View {
  @Binding var email: String
  @Environment(\.copy) private var copy

  var body: some View {
    TextField(copy("auth.email"), text: $email)
      .textContentType(.username)
      .keyboardType(.emailAddress)
      .textInputAutocapitalization(.never)
      .autocorrectionDisabled()
  }
}
