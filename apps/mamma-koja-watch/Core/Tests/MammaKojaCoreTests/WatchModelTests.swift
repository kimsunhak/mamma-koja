import Foundation
import Testing

@testable import MammaKojaCore

@MainActor
struct WatchModelTests {
  let server = FakeServer()
  let store = MemoryStore()
  let preferences: UserDefaults
  let clock = Clock()
  let pairing = Pairing(code: "004210", expiresAt: 600_000)

  final class Clock {
    var now = Date(epochMs: 0)
  }

  init() {
    preferences = UserDefaults(suiteName: "test-\(UUID().uuidString)")!
    server.pairing = .success(("새 열쇠", pairing))
  }

  private func makeModel() -> WatchModel {
    WatchModel(server: server, store: store, preferences: preferences, now: { clock.now })
  }

  private func connectedModel() async -> WatchModel {
    store.credentials = Credentials(token: "열쇠", pairing: nil)
    server.status = .success(status())
    let model = makeModel()
    await model.refresh()
    return model
  }

  @Test("처음 열면 숫자를 보여주고, 휴대폰에서 넣으면 상태를 보여준다")
  func pairs() async {
    let model = makeModel()
    #expect(model.phase == .pairing(code: nil))
    await model.refresh()
    #expect(model.phase == .pairing(code: "004210"))

    server.status = .failure(.notConnected)
    await model.refresh()
    #expect(model.phase == .pairing(code: "004210"))
    #expect(model.problem == nil)

    server.status = .success(status())
    await model.refresh()
    #expect(model.phase == .connected(status()))
    #expect(store.credentials == Credentials(token: "새 열쇠", pairing: nil))
    #expect(server.pairingCount == 1)
  }

  @Test("숫자를 기다리다 앱이 꺼져도 같은 숫자로 이어서 기다린다")
  func resumesPairing() async {
    await makeModel().refresh()
    let reopened = makeModel()
    #expect(reopened.phase == .pairing(code: "004210"))
    server.status = .success(status())
    await reopened.refresh()
    #expect(server.statusRequests.map(\.token) == ["새 열쇠"])
    #expect(reopened.phase == .connected(status()))
  }

  @Test("숫자의 기간이 지나면 새 숫자를 받는다")
  func renewsExpiredCode() async {
    let model = makeModel()
    await model.refresh()
    server.status = .failure(.notConnected)
    server.pairing = .success(("다음 열쇠", Pairing(code: "777777", expiresAt: 1_200_000)))
    clock.now = Date(epochMs: 600_000)
    await model.refresh()
    #expect(model.phase == .pairing(code: "777777"))
  }

  @Test("휴대폰에서 연결을 끊으면 다시 숫자를 보여준다")
  func disconnects() async {
    let model = await connectedModel()
    server.status = .failure(.notConnected)
    await model.refresh()
    #expect(model.phase == .pairing(code: "004210"))
    #expect(store.credentials?.token == "새 열쇠")
  }

  @Test("인터넷이 끊기면 마지막 상태를 남기고 알린다")
  func keepsStatusOffline() async {
    let model = await connectedModel()
    server.status = .failure(.unreachable)
    await model.refresh()
    #expect(model.phase == .connected(status()))
    #expect(model.problem == "서버에 연결하지 못했어요.")
    #expect(store.credentials?.token == "열쇠")

    server.status = .success(status())
    await model.refresh()
    #expect(model.problem == nil)
  }

  @Test("고른 아기를 기억하고, 늦게 온 이전 아기의 답은 버린다")
  func remembersBaby() async {
    let model = await connectedModel()
    server.beforeStatus = { [server] in
      server.status = .success(status(babyId: 2))
      await model.select(babyId: 2)
    }
    await model.refresh()
    #expect(model.phase == .connected(status(babyId: 2)))

    await makeModel().refresh()
    #expect(server.statusRequests.last?.babyId == 2)
  }

  @Test("하루 기록을 가져오고, 못 가져오면 이유를 알려준다")
  func loadsDay() async {
    let model = await connectedModel()
    let today = WatchDay(
      date: "2026-12-31", previousDate: "2026-12-30", nextDate: nil, records: [])
    server.day = .success(today)
    #expect(await model.day(babyId: 1, date: nil) == .loaded(today))
    server.day = .failure(.unreachable)
    #expect(await model.day(babyId: 1, date: nil) == .failed(message: "서버에 연결하지 못했어요."))
    server.day = .failure(.notConnected)
    #expect(
      await model.day(babyId: 1, date: nil) == .failed(message: "휴대폰과 다시 연결해 주세요."))
    #expect(model.phase == .pairing(code: "004210"))
  }

  @Test("저장하면 새 상태를 가져온다")
  func saves() async {
    let model = await connectedModel()
    let sleeping = status(ongoing: [BabyRecord(id: 7, kind: .sleep, startedAt: 5)])
    server.status = .success(sleeping)
    let action = WatchAction.create(babyId: 1, .sleep, startedAt: 5)
    #expect(await model.save(action) == .saved)
    #expect(server.actions == [action])
    #expect(model.phase == .connected(sleeping))
  }

  @Test("연결이 끊겨 저장하지 못했으면 다시 시도할 수 있다")
  func retriesWhenUnreachable() async {
    let model = await connectedModel()
    server.performed = .failure(.unreachable)
    let result = await model.save(.create(babyId: 1, .breast, startedAt: 5))
    guard case .failed(_, canRetry: true) = result else {
      Issue.record("다시 시도할 수 있어야 한다: \(result)")
      return
    }
  }

  @Test("서버가 거절하면 이유를 보여주고 다시 보내지 않는다")
  func showsRefusal() async {
    let model = await connectedModel()
    server.performed = .failure(.refused("이유"))
    #expect(
      await model.save(.create(babyId: 1, .breast, startedAt: 5))
        == .failed(message: "이유", canRetry: false))
  }

  @Test("끝내기를 다시 보냈을 때 이미 끝나 있으면 저장된 것으로 본다")
  func treatsFinishedRetryAsSaved() async {
    let model = await connectedModel()
    let finish = WatchAction.finish(recordId: 7, amountMl: nil)
    server.performed = .failure(.refused("이미 바꾼 기록"))
    #expect(await model.save(finish) == .failed(message: "이미 바꾼 기록", canRetry: false))
    #expect(await model.save(finish, isRetry: true) == .saved)

    server.status = .success(
      status(ongoing: [BabyRecord(id: 7, kind: .sleep, startedAt: 5)]))
    #expect(
      await model.save(finish, isRetry: true) == .failed(message: "이미 바꾼 기록", canRetry: false))
  }

  @Test("저장하다 연결이 끊긴 것을 알면 다시 숫자를 보여준다")
  func savingAfterDisconnect() async {
    let model = await connectedModel()
    server.performed = .failure(.notConnected)
    let result = await model.save(.create(babyId: 1, .breast, startedAt: 5))
    #expect(result == .failed(message: "연결이 끊겨서 저장하지 않았어요.", canRetry: false))
    #expect(model.phase == .pairing(code: "004210"))
  }
}
