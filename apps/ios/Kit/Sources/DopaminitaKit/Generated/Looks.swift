// Written by apps/ios/scripts/resources.mjs from the web kit. Do not edit.

/// The colours a service is told apart by. They belong to their owners.
extension Service {
  /// One, or those of a gradient from the bottom left to the top right.
  public var tile: [UInt32] {
    switch self {
    case .x: [0x000000]
    case .instagram: [0xFEDA75, 0xFA7E1E, 0xD62976, 0x962FBF, 0x4F5BD5]
    case .tiktok: [0x010101]
    case .youtube: [0xFF0000]
    case .reddit: [0xFF4500]
    case .facebook: [0x0866FF]
    case .threads: [0x000000]
    case .snapchat: [0xFFFC00]
    case .twitch: [0x9146FF]
    case .netflix: [0x000000]
    case .linkedin: [0x0A66C2]
    case .pinterest: [0xBD081C]
    case .custom: [0x8E8E93]
    }
  }

  public var ink: UInt32 {
    switch self {
    case .x: 0xFFFFFF
    case .instagram: 0xFFFFFF
    case .tiktok: 0xFFFFFF
    case .youtube: 0xFFFFFF
    case .reddit: 0xFFFFFF
    case .facebook: 0xFFFFFF
    case .threads: 0xFFFFFF
    case .snapchat: 0x000000
    case .twitch: 0xFFFFFF
    case .netflix: 0xE50914
    case .linkedin: 0xFFFFFF
    case .pinterest: 0xFFFFFF
    case .custom: 0xFFFFFF
    }
  }
}
