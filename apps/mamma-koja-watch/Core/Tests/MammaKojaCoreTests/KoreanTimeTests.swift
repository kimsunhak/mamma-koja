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

  @Test("기록의 시각을 보고 있는 날에 맞춰 보여준다")
  func recordTime() throws {
    let day = try #require(KoreanTime.startOfDay("2026-12-31"))
    let night = try at("2026-12-30T23:30").epochMs
    let morning = try at("2026-12-31T06:00").epochMs
    let record = { (kind: RecordKind, start: EpochMs, end: EpochMs?) in
      BabyRecord(id: 1, kind: kind, startedAt: start, endedAt: end).time(viewedOn: day)
    }
    #expect(record(.sleep, night, morning) == "12월 30일 오후 11:30 ~ 오전 6:00 (6시간 30분)")
    #expect(record(.breast, morning, nil) == "오전 6:00부터")
    #expect(record(.pumping, morning, nil) == "오전 6:00")
    #expect(record(.diaper, morning, nil) == "오전 6:00")
    #expect(KoreanTime.monthAndDay(day) == "12월 31일")
  }

  @Test(
    "지난 시간을 보여준다",
    arguments: [(-30, "0분"), (59, "0분"), (3540, "59분"), (7200, "2시간"), (7500, "2시간 5분")])
  func elapsed(seconds: Int, expected: String) {
    let start = Date(epochMs: 0)
    #expect(KoreanTime.elapsed(since: start, now: start + TimeInterval(seconds)) == expected)
  }
}
