#if os(iOS)
  import DopaminitaKit
  import SwiftUI

  extension EnvironmentValues {
    /// The app's words, in the language it runs in.
    @Entry public var copy = Copy(.en)
  }
#endif
