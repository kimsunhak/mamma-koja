import Foundation

public enum WatchServerError: Error, Equatable {
  /// 휴대폰에서 연결하지 않았거나 연결을 끊었다.
  case notConnected
  /// 서버가 이유를 알려주며 거절했다. 다시 보내도 같다.
  case refused(String)
  /// 저장됐는지 알 수 없다. 다시 보낼 수 있다.
  case unreachable
}

public struct Pairing: Codable, Equatable, Sendable {
  public let code: String
  public let expiresAt: EpochMs

  public init(code: String, expiresAt: EpochMs) {
    self.code = code
    self.expiresAt = expiresAt
  }
}

/// 던지는 오류는 모두 `WatchServerError` 다.
public protocol WatchServer: Sendable {
  func startPairing() async throws(WatchServerError) -> (token: String, pairing: Pairing)
  func status(token: String, babyId: Int?) async throws(WatchServerError) -> WatchStatus
  /// 날짜가 없으면 오늘이다.
  func day(token: String, babyId: Int, date: String?) async throws(WatchServerError) -> WatchDay
  func perform(_ action: WatchAction, token: String) async throws(WatchServerError)
}

/// 다시 보낼 때 시작 시각이 그대로여야 서버가 같은 기록으로 알아본다.
public enum WatchAction: Equatable, Sendable {
  case create(babyId: Int, NewRecord, startedAt: EpochMs)
  case finish(recordId: Int, amountMl: Int?)
}

public struct HTTPWatchServer: WatchServer {
  private static let timeoutSeconds: TimeInterval = 15

  private let origin: URL
  private let session: URLSession

  public init(origin: URL, protocolClasses: [AnyClass]? = nil) {
    self.origin = origin
    let configuration = URLSessionConfiguration.ephemeral
    configuration.timeoutIntervalForRequest = Self.timeoutSeconds
    configuration.requestCachePolicy = .reloadIgnoringLocalCacheData
    if let protocolClasses { configuration.protocolClasses = protocolClasses }
    session = URLSession(configuration: configuration)
  }

  public func startPairing() async throws(WatchServerError) -> (token: String, pairing: Pairing) {
    struct Body: Decodable {
      let code: String
      let token: String
      let expiresAt: EpochMs
    }
    let body: Body = try decode(try await send("POST", "pairings"))
    return (body.token, Pairing(code: body.code, expiresAt: body.expiresAt))
  }

  public func status(token: String, babyId: Int?) async throws(WatchServerError) -> WatchStatus {
    let query = babyId.map { [URLQueryItem(name: "babyId", value: String($0))] } ?? []
    return try decode(try await send("GET", "status", query: query, token: token))
  }

  public func day(token: String, babyId: Int, date: String?) async throws(WatchServerError)
    -> WatchDay
  {
    var query = [URLQueryItem(name: "babyId", value: String(babyId))]
    if let date { query.append(URLQueryItem(name: "date", value: date)) }
    return try decode(try await send("GET", "records", query: query, token: token))
  }

  public func perform(_ action: WatchAction, token: String) async throws(WatchServerError) {
    switch action {
    case .create(let babyId, let new, let startedAt):
      let body = CreateRecordBody(babyId: babyId, record: .init(new: new, startedAt: startedAt))
      _ = try await send("POST", "records", token: token, body: body)
    case .finish(let recordId, let amountMl):
      let body = ["amountMl": amountMl].compactMapValues { $0 }
      _ = try await send("POST", "records/\(recordId)/finish", token: token, body: body)
    }
  }

  private func send(
    _ method: String, _ path: String, query: [URLQueryItem] = [], token: String? = nil,
    body: (any Encodable)? = nil
  ) async throws(WatchServerError) -> Data {
    var url = origin.appending(path: "api/watch/\(path)")
    if !query.isEmpty { url.append(queryItems: query) }
    var request = URLRequest(url: url)
    request.httpMethod = method
    if let token {
      request.setValue("Bearer \(token)", forHTTPHeaderField: "Authorization")
    }

    let data: Data
    let response: URLResponse
    do {
      if let body {
        request.httpBody = try JSONEncoder().encode(body)
        request.setValue("application/json", forHTTPHeaderField: "Content-Type")
      }
      (data, response) = try await session.data(for: request)
    } catch {
      throw .unreachable
    }
    guard let status = (response as? HTTPURLResponse)?.statusCode else { throw .unreachable }
    if (200..<300).contains(status) { return data }
    if status == 401 { throw .notConnected }

    struct Refusal: Decodable { let message: String }
    // 서버가 정한 문구가 없으면 앱이 만든 응답이 아니라 중간의 장애다.
    guard let refusal = try? JSONDecoder().decode(Refusal.self, from: data) else {
      throw .unreachable
    }
    throw .refused(refusal.message)
  }

  private func decode<T: Decodable>(_ data: Data) throws(WatchServerError) -> T {
    do {
      return try JSONDecoder().decode(T.self, from: data)
    } catch {
      throw .refused("서버의 답을 읽지 못했어요. 워치 앱을 새로 설치해 주세요.")
    }
  }
}
