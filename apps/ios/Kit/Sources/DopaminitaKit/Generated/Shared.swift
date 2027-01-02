// Written by apps/ios/scripts/resources.mjs from packages/shared. Do not edit.

public enum Limits {
  public static let openMinutes = [15, 30, 60]
  public static let guardians = 8
  public static let blocks = 30
  public static let domainsPerBlock = 20
  public static let pinLength = 4
  public static let changeMinutes = 15
  public static let aloneAfterHours = 24
}

/// What people usually want out of reach, and what they named themselves.
public enum Service: String, Codable, CaseIterable, Sendable {
  case x
  case instagram
  case tiktok
  case youtube
  case reddit
  case facebook
  case threads
  case snapchat
  case twitch
  case netflix
  case linkedin
  case pinterest
  case custom

  /// Those with a name of their own.
  public static let known: [Service] = allCases.filter { $0 != .custom }

  /// A service this version has never heard of is still something to keep shut.
  public init(from decoder: any Decoder) throws {
    let key = try decoder.singleValueContainer().decode(String.self)
    self = Service(rawValue: key) ?? .custom
  }

  /// Empty for what people named themselves.
  public var name: String {
    switch self {
    case .x: "X"
    case .instagram: "Instagram"
    case .tiktok: "TikTok"
    case .youtube: "YouTube"
    case .reddit: "Reddit"
    case .facebook: "Facebook"
    case .threads: "Threads"
    case .snapchat: "Snapchat"
    case .twitch: "Twitch"
    case .netflix: "Netflix"
    case .linkedin: "LinkedIn"
    case .pinterest: "Pinterest"
    case .custom: ""
    }
  }

  public var domains: [String] {
    switch self {
    case .x: ["x.com", "twitter.com"]
    case .instagram: ["instagram.com"]
    case .tiktok: ["tiktok.com"]
    case .youtube: ["youtube.com", "youtu.be"]
    case .reddit: ["reddit.com", "redd.it"]
    case .facebook: ["facebook.com", "fb.com"]
    case .threads: ["threads.com", "threads.net"]
    case .snapchat: ["snapchat.com"]
    case .twitch: ["twitch.tv"]
    case .netflix: ["netflix.com"]
    case .linkedin: ["linkedin.com"]
    case .pinterest: ["pinterest.com", "pinterest.es", "pin.it"]
    case .custom: []
    }
  }
}

extension Plush {
  public static let all: [Plush] = ["bruna", "nil", "mar", "roc", "lua", "teo", "blai", "zoe"]
    .map(Plush.init(rawValue:))
}

/// What a guardian can answer with one tap when they say no.
public let declineReplies: Set<String> = ["later", "breathe", "walk", "call"]
