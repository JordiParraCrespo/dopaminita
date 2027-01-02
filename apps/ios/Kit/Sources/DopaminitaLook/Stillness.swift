#if os(iOS)
  import SwiftUI

  extension EnvironmentValues {
    /// Nothing moves for ever. A test waits until the screen is at rest, and a
    /// plush that breathes never is.
    @Entry public var isStill = false
  }
#endif
