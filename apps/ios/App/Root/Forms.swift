import DopaminitaKit
import DopaminitaLook
import SwiftUI

/// A sheet with a form in it, a way out, and the one thing the form is for.
struct FormSheet<Content: View, Submit: View>: View {
  let title: String
  @ViewBuilder let content: Content
  @ViewBuilder let submit: Submit

  var body: some View {
    NavigationStack {
      Form { content }
        .safeAreaBar(edge: .bottom) { submit }
        .scrollEdgeEffectStyle(.soft, for: .bottom)
        .navigationTitle(title)
        .navigationBarTitleDisplayMode(.inline)
        .toolbar { ToolbarItem(placement: .cancellationAction) { CloseButton() } }
    }
    .presentationDetents([.large])
  }
}

struct CloseButton: View {
  @Environment(\.dismiss) private var dismiss

  var body: some View { Button(role: .close) { dismiss() }.tint(.primary) }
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
          .foregroundStyle(Color.badInk)
          .accessibilityIdentifier("problem")
      }
    }
  }
}

/// The one thing a form is for: under it, and over the keyboard while there is one.
struct SubmitButton: View {
  private let title: String
  private let color: Color
  private let isRunning: Bool
  private let action: () -> Void

  init(
    _ title: String, color: Color = .own, isRunning: Bool, action: @escaping () -> Void
  ) {
    self.title = title
    self.color = color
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
    .prominent(color)
    .controlSize(.extraLarge)
    .allowsHitTesting(!isRunning)
    .padding(.horizontal, 20)
    // The field one types in stops right above this. This much shows all of its row.
    .padding(.top, 14)
    .padding(.bottom, 8)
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
