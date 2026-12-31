import Foundation

@testable import MammaKojaCore

/// 정해 둔 답을 돌려주고 받은 요청을 남긴다. 모든 테스트가 메인 액터에서 순서대로 부른다.
final class FakeServer: WatchServer, @unchecked Sendable {
  var pairing: Result<(token: String, pairing: Pairing), WatchServerError> = .failure(.unreachable)
  var status: Result<WatchStatus, WatchServerError> = .failure(.unreachable)
  var day: Result<WatchDay, WatchServerError> = .failure(.unreachable)
  var performed: Result<Void, WatchServerError> = .success(())
  /// 답하기 직전에 부른다. 기다리는 동안 일어나는 일을 흉내 낸다.
  var beforeStatus: (@MainActor () async -> Void)?

  private(set) var pairingCount = 0
  private(set) var statusRequests: [(token: String, babyId: Int?)] = []
  private(set) var actions: [WatchAction] = []

  func startPairing() async throws(WatchServerError) -> (token: String, pairing: Pairing) {
    pairingCount += 1
    return try pairing.get()
  }

  func status(token: String, babyId: Int?) async throws(WatchServerError) -> WatchStatus {
    statusRequests.append((token, babyId))
    let answer = status
    let hook = beforeStatus
    beforeStatus = nil
    await hook?()
    return try answer.get()
  }

  func day(token: String, babyId: Int, date: String?) async throws(WatchServerError) -> WatchDay {
    try day.get()
  }

  func perform(_ action: WatchAction, token: String) async throws(WatchServerError) {
    actions.append(action)
    try performed.get()
  }
}

final class MemoryStore: CredentialStore {
  var credentials: Credentials?

  init(_ credentials: Credentials? = nil) {
    self.credentials = credentials
  }

  func load() -> Credentials? { credentials }
  func save(_ credentials: Credentials?) { self.credentials = credentials }
}

func status(babyId: Int = 1, ongoing: [BabyRecord] = []) -> WatchStatus {
  WatchStatus(
    babies: [Baby(id: 1, name: "콩이"), Baby(id: 2, name: "팥이")],
    selected: .init(
      babyId: babyId, latest: LatestRecords(feeding: nil, sleep: nil, diaper: nil),
      ongoing: ongoing))
}
