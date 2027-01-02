import DopaminitaKit
import DopaminitaLook
import SwiftUI

struct SignUpForm: View {
  @Environment(LockStore.self) private var store
  @Environment(\.copy) private var copy
  @State private var firstName = ""
  @State private var lastName = ""
  @State private var email = ""
  @State private var password = ""
  @State private var attempt = Attempt()

  private var isWhole: Bool {
    ![firstName, lastName, email].contains { $0.trimmingCharacters(in: .whitespaces).isEmpty }
      && password.count >= 8
  }

  var body: some View {
    FormSheet(title: copy("auth.register.title")) {
      Section {
        TextField(copy("auth.firstName"), text: $firstName).textContentType(.givenName)
        TextField(copy("auth.lastName"), text: $lastName).textContentType(.familyName)
      } header: {
        Text(copy("auth.register.description")).textCase(nil)
      }
      Section {
        EmailField(email: $email)
        SecureField(copy("auth.register.passwordPlaceholder"), text: $password)
          .textContentType(.newPassword)
      } footer: {
        Text(copy("auth.passwordRules.length"))
      }
      ProblemRow(attempt.problem)
      Section {
        SubmitButton(copy("auth.register.submit"), isRunning: attempt.isRunning) {
          Task {
            await attempt.run(copy) {
              try await store.server.signUp(
                NewAccount(
                  firstName: firstName.trimmingCharacters(in: .whitespaces),
                  lastName: lastName.trimmingCharacters(in: .whitespaces),
                  email: email.trimmingCharacters(in: .whitespaces), password: password))
              await store.signedIn()
            }
          }
        }
        .disabled(!isWhole)
      }
    }
  }
}
