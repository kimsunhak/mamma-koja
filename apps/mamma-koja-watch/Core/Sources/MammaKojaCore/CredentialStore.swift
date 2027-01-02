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
  private let accessGroup: String

  public init(service: String, accessGroup: String) {
    self.service = service
    self.accessGroup = accessGroup
  }

  /// 묶음을 적지 않아서 앱 혼자 쓰던 자리의 열쇠도 찾고 지운다.
  private var query: [CFString: Any] {
    [kSecClass: kSecClassGenericPassword, kSecAttrService: service]
  }

  public func load() -> Credentials? {
    var item: CFTypeRef?
    let request = query.merging([kSecReturnData: true, kSecReturnAttributes: true]) { $1 }
    guard SecItemCopyMatching(request as CFDictionary, &item) == errSecSuccess,
      let found = item as? [CFString: Any], let data = found[kSecValueData] as? Data,
      let credentials = try? JSONDecoder().decode(Credentials.self, from: data)
    else { return nil }
    // 앱 혼자 쓰던 자리에 있으면 옮겨서, 다시 연결하지 않아도 바로가기가 읽게 한다.
    if found[kSecAttrAccessGroup] as? String != accessGroup { save(credentials) }
    return credentials
  }

  public func save(_ credentials: Credentials?) {
    SecItemDelete(query as CFDictionary)
    guard let credentials, let data = try? JSONEncoder().encode(credentials) else { return }
    let item = query.merging([
      kSecValueData: data,
      kSecAttrAccessGroup: accessGroup,
      kSecAttrAccessible: kSecAttrAccessibleAfterFirstUnlockThisDeviceOnly,
    ]) { $1 }
    let status = SecItemAdd(item as CFDictionary, nil)
    // 저장하지 못해도 앱을 닫기 전까지는 쓸 수 있다. 다음에 열면 다시 연결하게 된다.
    if status != errSecSuccess { NSLog("워치 열쇠를 저장하지 못했다: \(status)") }
  }
}
