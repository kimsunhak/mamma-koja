import Foundation
import Testing

@testable import MammaKojaCore

struct KoreanTimeTests {
  private func at(_ iso: String) throws -> Date {
    try Date("\(iso):00+09:00", strategy: .iso8601)
  }

  @Test(
    "휴대폰 화면과 같은 모양으로 시각을 보여준다",
    arguments: [
      ("2026-12-31T00:05", "오전 12:05"), ("2026-12-31T12:00", "오후 12:00"),
      ("2026-12-31T15:07", "오후 3:07"), ("2026-12-30T23:59", "12월 30일 오후 11:59"),
    ])
  func clock(date: String, expected: String) throws {
    #expect(try KoreanTime.clock(at(date), now: at("2026-12-31T16:00")) == expected)
  }

  @Test(
    "지난 시간을 보여준다",
    arguments: [(-30, "0분"), (59, "0분"), (3540, "59분"), (7200, "2시간"), (7500, "2시간 5분")])
  func elapsed(seconds: Int, expected: String) {
    let start = Date(epochMs: 0)
    #expect(KoreanTime.elapsed(since: start, now: start + TimeInterval(seconds)) == expected)
  }
}
