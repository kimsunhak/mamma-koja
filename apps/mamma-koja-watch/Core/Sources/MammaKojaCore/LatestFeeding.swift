import Foundation

/// 시계 화면에 보여줄 마지막 수유. 앱이 꺼져 있을 때도 바로가기가 혼자 가져온다.
@MainActor
public struct LatestFeeding {
  private static let cacheKey = "latestFeeding"

  private struct Cache: Codable {
    let babyId: Int?
    let startedAt: EpochMs
  }

  private let server: any WatchServer
  private let store: any CredentialStore
  private let preferences: UserDefaults

  public init(server: any WatchServer, store: any CredentialStore, preferences: UserDefaults) {
    self.server = server
    self.store = store
    self.preferences = preferences
  }

  /// 연결하지 않았거나 수유 기록이 없으면 없다. 인터넷이 끊기면 마지막으로 가져온 때를 돌려준다.
  public func startedAt() async -> Date? {
    guard let credentials = store.load(), credentials.pairing == nil else { return nil }
    let babyId = preferences.selectedBabyId
    do {
      let status = try await server.status(token: credentials.token, babyId: babyId)
      let startedAt = status.selected?.latest.feeding?.startedAt
      cache = startedAt.map { Cache(babyId: babyId, startedAt: $0) }
      return startedAt.map { Date(epochMs: $0) }
    } catch .notConnected {
      cache = nil
      return nil
    } catch {
      guard let cache, cache.babyId == babyId else { return nil }
      return Date(epochMs: cache.startedAt)
    }
  }

  private var cache: Cache? {
    get {
      preferences.data(forKey: Self.cacheKey).flatMap {
        try? JSONDecoder().decode(Cache.self, from: $0)
      }
    }
    nonmutating set {
      preferences.set(newValue.flatMap { try? JSONEncoder().encode($0) }, forKey: Self.cacheKey)
    }
  }
}
