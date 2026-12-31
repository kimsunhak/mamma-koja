import Foundation
import Observation

@MainActor
@Observable
public final class WatchModel {
  public enum Phase: Equatable {
    /// 숫자를 받기 전이면 없다.
    case pairing(code: String?)
    /// 상태를 받기 전이면 없다.
    case connected(WatchStatus?)
  }

  public enum SaveResult: Equatable {
    case saved
    /// 다시 보내도 되는 실패일 때만 `canRetry` 가 참이다.
    case failed(message: String, canRetry: Bool)
  }

  public enum DayResult: Equatable {
    case loaded(WatchDay)
    case failed(message: String)
  }

  private static let refreshInterval = Duration.seconds(60)
  private static let pairingInterval = Duration.seconds(3)
  private static let babyKey = "selectedBabyId"
  private static let unreachableMessage = "서버에 연결하지 못했어요."

  public private(set) var phase: Phase
  /// 마지막으로 서버에서 가져오지 못한 이유. 가져오면 사라진다.
  public private(set) var problem: String?

  private let server: any WatchServer
  private let store: any CredentialStore
  private let preferences: UserDefaults
  private let now: () -> Date
  private var credentials: Credentials? {
    didSet { if credentials != oldValue { store.save(credentials) } }
  }

  public init(
    server: any WatchServer, store: any CredentialStore,
    preferences: UserDefaults = .standard, now: @escaping () -> Date = { Date() }
  ) {
    self.server = server
    self.store = store
    self.preferences = preferences
    self.now = now
    let saved = store.load()
    credentials = saved
    phase =
      if let saved, saved.pairing == nil {
        .connected(nil)
      } else {
        .pairing(code: saved?.pairing?.code)
      }
  }

  private var selectedBabyId: Int? {
    get { preferences.object(forKey: Self.babyKey) as? Int }
    set { preferences.set(newValue, forKey: Self.babyKey) }
  }

  /// 앱이 켜져 있는 동안 부르는 쪽이 취소할 때까지 돈다.
  public func run() async {
    while !Task.isCancelled {
      await refresh()
      try? await Task.sleep(for: isConnected ? Self.refreshInterval : Self.pairingInterval)
    }
  }

  public func refresh() async {
    guard let credentials else { return await startPairing() }
    let babyId = selectedBabyId
    do {
      let status = try await server.status(token: credentials.token, babyId: babyId)
      // 기다리는 사이에 아기를 바꿨으면 바꾼 아기의 답이 따로 온다.
      guard babyId == selectedBabyId, self.credentials?.token == credentials.token else { return }
      self.credentials?.pairing = nil
      problem = nil
      phase = .connected(status)
    } catch .notConnected {
      await handleNotConnected(credentials)
    } catch {
      problem = message(for: error)
    }
  }

  public func select(babyId: Int) async {
    selectedBabyId = babyId
    await refresh()
  }

  /// 날짜가 없으면 오늘이다.
  public func day(babyId: Int, date: String?) async -> DayResult {
    guard let credentials else { return .failed(message: Self.unreachableMessage) }
    do {
      return .loaded(try await server.day(token: credentials.token, babyId: babyId, date: date))
    } catch .notConnected {
      await handleNotConnected(credentials)
      return .failed(message: "휴대폰과 다시 연결해 주세요.")
    } catch {
      return .failed(message: message(for: error))
    }
  }

  /// `isRetry` 면 앞서 보낸 요청이 이미 저장됐을 수 있다.
  public func save(_ action: WatchAction, isRetry: Bool = false) async -> SaveResult {
    guard let credentials else {
      return .failed(message: "휴대폰과 먼저 연결해 주세요.", canRetry: false)
    }
    do {
      try await server.perform(action, token: credentials.token)
      await refresh()
      return .saved
    } catch .refused(let reason) {
      await refresh()
      // 끝내기를 다시 보냈는데 끝낼 것이 없으면 앞의 요청이 저장된 것이다.
      if isRetry, case .finish(let recordId, _) = action, !isOngoing(recordId) { return .saved }
      return .failed(message: reason, canRetry: false)
    } catch .notConnected {
      await handleNotConnected(credentials)
      return .failed(message: "연결이 끊겨서 저장하지 않았어요.", canRetry: false)
    } catch {
      return .failed(
        message: "저장했는지 확인하지 못했어요. 다시 시도해도 두 번 기록되지 않아요.", canRetry: true)
    }
  }

  private var isConnected: Bool {
    if case .connected = phase { true } else { false }
  }

  private func isOngoing(_ recordId: Int) -> Bool {
    guard case .connected(let status) = phase else { return false }
    return status?.selected?.ongoing.contains { $0.id == recordId } ?? false
  }

  private func handleNotConnected(_ refused: Credentials) async {
    // 응답을 기다리는 사이에 다시 연결했으면 새 연결을 지우지 않는다.
    guard credentials == refused else { return }
    if let pairing = refused.pairing, now().epochMs < pairing.expiresAt {
      problem = nil
      return
    }
    credentials = nil
    await startPairing()
  }

  private func startPairing() async {
    phase = .pairing(code: nil)
    do {
      let (token, pairing) = try await server.startPairing()
      credentials = Credentials(token: token, pairing: pairing)
      problem = nil
      phase = .pairing(code: pairing.code)
    } catch {
      problem = message(for: error)
    }
  }

  private func message(for error: WatchServerError) -> String {
    if case .refused(let reason) = error { return reason }
    return Self.unreachableMessage
  }
}
