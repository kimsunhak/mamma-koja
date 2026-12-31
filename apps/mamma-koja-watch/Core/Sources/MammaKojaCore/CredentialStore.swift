import Foundation
import Security

public struct Credentials: Codable, Equatable, Sendable {
  public let token: String
  /// 휴대폰에서 숫자를 넣기를 기다리는 동안에만 있다.
  public var pairing: Pairing?

  public init(token: String, pairing: Pairing?) {
    self.token = token
    self.pairing = pairing
  }
}

public protocol CredentialStore {
  func load() -> Credentials?
  func save(_ credentials: Credentials?)
}

public struct KeychainCredentialStore: CredentialStore {
  private let service: String

  public init(service: String) {
    self.service = service
  }

  private var query: [CFString: Any] {
    [kSecClass: kSecClassGenericPassword, kSecAttrService: service]
  }

  public func load() -> Credentials? {
    var item: CFTypeRef?
    let request = query.merging([kSecReturnData: true]) { $1 }
    guard SecItemCopyMatching(request as CFDictionary, &item) == errSecSuccess,
      let data = item as? Data
    else { return nil }
    return try? JSONDecoder().decode(Credentials.self, from: data)
  }

  public func save(_ credentials: Credentials?) {
    SecItemDelete(query as CFDictionary)
    guard let credentials, let data = try? JSONEncoder().encode(credentials) else { return }
    let item = query.merging([
      kSecValueData: data,
      kSecAttrAccessible: kSecAttrAccessibleAfterFirstUnlockThisDeviceOnly,
    ]) { $1 }
    let status = SecItemAdd(item as CFDictionary, nil)
    // 저장하지 못해도 앱을 닫기 전까지는 쓸 수 있다. 다음에 열면 다시 연결하게 된다.
    if status != errSecSuccess { NSLog("워치 열쇠를 저장하지 못했다: \(status)") }
  }
}
