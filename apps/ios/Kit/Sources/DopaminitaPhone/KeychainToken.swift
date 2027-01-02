#if os(iOS)
  import DopaminitaKit
  import Foundation
  import Security

  /// Who is signed in, in the Keychain: for the app and its extensions, on this
  /// phone alone, and also while it is locked, which is when an app that was
  /// open may have to be shut.
  public struct KeychainToken: TokenKeeping {
    private let group: String

    public init(group: String = Build.group) { self.group = group }

    private var query: [CFString: Any] {
      [
        kSecClass: kSecClassGenericPassword,
        kSecAttrService: "dopaminita",
        kSecAttrAccount: "session",
        // An app group is a Keychain group too, and needs no team in its name.
        kSecAttrAccessGroup: group,
      ]
    }

    public func token() -> String? {
      var found: CFTypeRef?
      let wanted = query.merging([kSecReturnData: true]) { $1 }
      guard SecItemCopyMatching(wanted as CFDictionary, &found) == errSecSuccess,
        let data = found as? Data
      else { return nil }
      return String(data: data, encoding: .utf8)
    }

    public func keep(_ token: String?) {
      SecItemDelete(query as CFDictionary)
      guard let token else { return }
      let item = query.merging([
        kSecValueData: Data(token.utf8),
        kSecAttrAccessible: kSecAttrAccessibleAfterFirstUnlockThisDeviceOnly,
      ]) { $1 }
      SecItemAdd(item as CFDictionary, nil)
    }
  }
#endif
