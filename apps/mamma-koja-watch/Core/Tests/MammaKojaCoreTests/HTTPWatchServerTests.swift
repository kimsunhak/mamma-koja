import Foundation
import Testing

@testable import MammaKojaCore

/// 네트워크에 나가지 않고 정해 둔 답을 돌려준다.
final class StubProtocol: URLProtocol, @unchecked Sendable {
  nonisolated(unsafe) static var status = 200
  nonisolated(unsafe) static var body = ""
  nonisolated(unsafe) static var lastRequest: URLRequest?
  nonisolated(unsafe) static var lastBody: Data?

  override class func canInit(with request: URLRequest) -> Bool { true }
  override class func canonicalRequest(for request: URLRequest) -> URLRequest { request }
  override func stopLoading() {}

  override func startLoading() {
    Self.lastRequest = request
    Self.lastBody = request.httpBodyStream.map(Self.readAll)
    let response = HTTPURLResponse(
      url: request.url!, statusCode: Self.status, httpVersion: nil, headerFields: nil)!
    client?.urlProtocol(self, didReceive: response, cacheStoragePolicy: .notAllowed)
    client?.urlProtocol(self, didLoad: Data(Self.body.utf8))
    client?.urlProtocolDidFinishLoading(self)
  }

  private static func readAll(_ stream: InputStream) -> Data {
    stream.open()
    defer { stream.close() }
    var data = Data()
    var buffer = [UInt8](repeating: 0, count: 1024)
    while case let count = stream.read(&buffer, maxLength: buffer.count), count > 0 {
      data.append(contentsOf: buffer[..<count])
    }
    return data
  }
}

@Suite(.serialized)
struct HTTPWatchServerTests {
  let server = HTTPWatchServer(
    origin: URL(string: "https://example.com")!, protocolClasses: [StubProtocol.self])

  private func answer(_ status: Int, _ body: String = "") {
    StubProtocol.status = status
    StubProtocol.body = body
  }

  private func sentBody() throws -> NSDictionary {
    let data = try #require(StubProtocol.lastBody)
    return try #require(JSONSerialization.jsonObject(with: data) as? NSDictionary)
  }

  @Test("상태를 읽는다")
  func readsStatus() async throws {
    answer(
      200,
      """
      {"babies":[{"id":1,"name":"콩이"}],"selected":{"babyId":1,"latest":{
      "feeding":{"id":3,"kind":"formula","startedAt":1798700000000,"endedAt":null,"amountMl":120},
      "sleep":null,
      "diaper":{"id":2,"kind":"diaper","startedAt":1798600000000,"contents":"both"}},
      "ongoing":[{"id":3,"kind":"formula","startedAt":1798700000000,"endedAt":null,"amountMl":120}]}}
      """)
    let status = try await server.status(token: "열쇠", babyId: 1)
    #expect(status.selected?.latest.feeding?.title == "분유수유 120ml")
    #expect(status.selected?.latest.diaper?.title == "기저귀 소변·대변")
    #expect(status.selected?.latest.sleep == nil)
    #expect(status.selected?.ongoing.map(\.id) == [3])

    let request = try #require(StubProtocol.lastRequest)
    #expect(request.url?.absoluteString == "https://example.com/api/watch/status?babyId=1")
    #expect(request.value(forHTTPHeaderField: "Authorization") == "Bearer 열쇠")
  }

  @Test("하루 기록을 읽는다")
  func readsDay() async throws {
    answer(
      200,
      """
      {"date":"2026-12-30","previousDate":"2026-12-29","nextDate":"2026-12-31",
      "records":[{"id":4,"kind":"pumping","startedAt":1798600000000,"amountMl":150}]}
      """)
    let day = try await server.day(token: "열쇠", babyId: 1, date: "2026-12-30")
    #expect(day.records.map(\.title) == ["유축 150ml"])
    #expect(day.nextDate == "2026-12-31")
    #expect(
      StubProtocol.lastRequest?.url?.absoluteString
        == "https://example.com/api/watch/records?babyId=1&date=2026-12-30")
  }

  @Test("새 기록은 서버가 요구하는 칸을 모두 보낸다")
  func sendsRecords() async throws {
    answer(201, #"{"id":1}"#)
    let expected: [(NewRecord, NSDictionary)] = [
      (.breast, ["kind": "breast", "startedAt": 5, "endedAt": NSNull()]),
      (.sleep, ["kind": "sleep", "startedAt": 5, "endedAt": NSNull()]),
      (
        .formula(amountMl: 120),
        ["kind": "formula", "startedAt": 5, "endedAt": NSNull(), "amountMl": 120]
      ),
      (
        .expressed(amountMl: 80),
        ["kind": "expressed", "startedAt": 5, "endedAt": NSNull(), "amountMl": 80]
      ),
      (.pumping(amountMl: 150), ["kind": "pumping", "startedAt": 5, "amountMl": 150]),
      (.diaper(.poop), ["kind": "diaper", "startedAt": 5, "contents": "poop"]),
    ]
    for (new, record) in expected {
      try await server.perform(.create(babyId: 1, new, startedAt: 5), token: "열쇠")
      #expect(try sentBody() == ["babyId": 1, "record": record])
    }
  }

  @Test("끝낼 때 양이 있으면 함께 보낸다")
  func sendsFinish() async throws {
    answer(204)
    try await server.perform(.finish(recordId: 7, amountMl: 90), token: "열쇠")
    #expect(StubProtocol.lastRequest?.url?.path() == "/api/watch/records/7/finish")
    #expect(try sentBody() == ["amountMl": 90])
    try await server.perform(.finish(recordId: 7, amountMl: nil), token: "열쇠")
    #expect(try sentBody() == [:])
  }

  @Test(
    "거절과 장애를 구분한다",
    arguments: [
      (401, #"{"message":"다시 연결"}"#, WatchServerError.notConnected),
      (409, #"{"message":"이유"}"#, .refused("이유")),
      (500, "Internal Server Error", .unreachable),
    ])
  func classifiesFailures(status: Int, body: String, expected: WatchServerError) async {
    answer(status, body)
    await #expect(throws: expected) {
      try await server.status(token: "열쇠", babyId: nil)
    }
  }
}
