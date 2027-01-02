import Foundation

/// 앱과 시계 화면 바로가기가 함께 쓰는 서버 주소, 연결 열쇠, 고른 아기
public struct SharedEnvironment {
  public let server: HTTPWatchServer
  public let store: KeychainCredentialStore
  public let preferences: UserDefaults

  public init(bundle: Bundle = .main) {
    guard let value = bundle.object(forInfoDictionaryKey: "ServerOrigin") as? String,
      let origin = URL(string: value), origin.host() != nil
    else { fatalError("Config/Local.xcconfig 의 서버 주소를 읽지 못했다") }
    guard let appGroup = bundle.object(forInfoDictionaryKey: "AppGroup") as? String,
      let preferences = UserDefaults(suiteName: appGroup)
    else { fatalError("앱과 바로가기가 나눠 쓰는 곳을 열지 못했다") }
    server = HTTPWatchServer(origin: origin)
    store = KeychainCredentialStore(service: "mamma-koja-watch", accessGroup: appGroup)
    self.preferences = preferences
  }
}

extension UserDefaults {
  private static let selectedBabyKey = "selectedBabyId"

  /// 워치에서 아기를 고르기 전이면 없다.
  public var selectedBabyId: Int? {
    get { object(forKey: Self.selectedBabyKey) as? Int }
    set { set(newValue, forKey: Self.selectedBabyKey) }
  }
}
