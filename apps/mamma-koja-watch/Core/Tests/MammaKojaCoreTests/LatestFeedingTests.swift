import Foundation
import Testing

@testable import MammaKojaCore

@MainActor
struct LatestFeedingTests {
  let server = FakeServer()
  let store = MemoryStore(Credentials(token: "열쇠", pairing: nil))
  let preferences = UserDefaults(suiteName: "test-\(UUID().uuidString)")!

  private var latestFeeding: LatestFeeding {
    LatestFeeding(server: server, store: store, preferences: preferences)
  }

  private func fed(at startedAt: EpochMs) -> WatchStatus {
    WatchStatus(
      babies: [Baby(id: 1, name: "콩이")],
      selected: .init(
        babyId: 1,
        latest: LatestRecords(
          feeding: BabyRecord(id: 1, kind: .breast, startedAt: startedAt), sleep: nil, diaper: nil),
        ongoing: []))
  }

  @Test("워치에서 고른 아기가 마지막으로 먹기 시작한 때를 가져온다")
  func loads() async {
    preferences.selectedBabyId = 2
    server.status = .success(fed(at: 1_000))
    #expect(await latestFeeding.startedAt() == Date(epochMs: 1_000))
    #expect(server.statusRequests.map(\.token) == ["열쇠"])
    #expect(server.statusRequests.map(\.babyId) == [2])
  }

  @Test("인터넷이 끊기면 그 아기의 마지막으로 가져온 때를 쓴다")
  func usesLastKnownOffline() async {
    server.status = .success(fed(at: 1_000))
    _ = await latestFeeding.startedAt()
    server.status = .failure(.unreachable)
    #expect(await latestFeeding.startedAt() == Date(epochMs: 1_000))

    preferences.selectedBabyId = 2
    #expect(await latestFeeding.startedAt() == nil)
  }

  @Test("수유 기록이 지워지면 앞서 가져온 때도 잊는다")
  func forgetsDeletedFeeding() async {
    server.status = .success(fed(at: 1_000))
    _ = await latestFeeding.startedAt()
    server.status = .success(status())
    #expect(await latestFeeding.startedAt() == nil)
    server.status = .failure(.unreachable)
    #expect(await latestFeeding.startedAt() == nil)
  }

  @Test("휴대폰에서 연결을 끊으면 보여주지 않는다")
  func hidesAfterDisconnect() async {
    server.status = .success(fed(at: 1_000))
    _ = await latestFeeding.startedAt()
    server.status = .failure(.notConnected)
    #expect(await latestFeeding.startedAt() == nil)
    server.status = .failure(.unreachable)
    #expect(await latestFeeding.startedAt() == nil)
  }

  @Test("휴대폰과 연결하기 전에는 서버를 부르지 않는다")
  func waitsForPairing() async {
    store.credentials = Credentials(
      token: "열쇠", pairing: Pairing(code: "004210", expiresAt: 600_000))
    #expect(await latestFeeding.startedAt() == nil)
    store.credentials = nil
    #expect(await latestFeeding.startedAt() == nil)
    #expect(server.statusRequests.isEmpty)
  }
}
