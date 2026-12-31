import Foundation

/// 워치의 시간대가 달라도 휴대폰 화면과 같은 한국 시간으로 보여준다.
public enum KoreanTime {
  private static let calendar: Calendar = {
    var calendar = Calendar(identifier: .gregorian)
    calendar.timeZone = TimeZone(secondsFromGMT: 9 * 60 * 60)!
    return calendar
  }()

  /// 오늘이 아니면 날짜를 붙인다.
  public static func clock(_ date: Date, now: Date) -> String {
    let parts = calendar.dateComponents([.month, .day, .hour, .minute], from: date)
    let hour24 = parts.hour!
    let meridiem = hour24 < 12 ? "오전" : "오후"
    let hour = hour24 % 12 == 0 ? 12 : hour24 % 12
    let minute = String(format: "%02d", parts.minute!)
    let clock = "\(meridiem) \(hour):\(minute)"
    return calendar.isDate(date, inSameDayAs: now)
      ? clock : "\(parts.month!)월 \(parts.day!)일 \(clock)"
  }

  /// `YYYY-MM-DD` 가 시작하는 때
  public static func startOfDay(_ dateKey: String) -> Date? {
    try? Date("\(dateKey)T00:00:00+09:00", strategy: .iso8601)
  }

  public static func monthAndDay(_ date: Date) -> String {
    let parts = calendar.dateComponents([.month, .day], from: date)
    return "\(parts.month!)월 \(parts.day!)일"
  }

  public static func elapsed(since date: Date, now: Date) -> String {
    let totalMinutes = max(0, Int(now.timeIntervalSince(date) / 60))
    let (hours, minutes) = totalMinutes.quotientAndRemainder(dividingBy: 60)
    if hours == 0 { return "\(minutes)분" }
    if minutes == 0 { return "\(hours)시간" }
    return "\(hours)시간 \(minutes)분"
  }
}
