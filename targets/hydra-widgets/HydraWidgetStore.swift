// Shared with the widget extension. scripts/sync-widget-core.cjs copies this
// canonical source; a regression check rejects mismatched copies.
import Foundation
import Darwin
import WidgetKit
import UserNotifications

struct HydraWidgetCup: Codable, Sendable {
  var name: String
  var amount: Double
}

struct HydraWeekendSchedule: Codable, Sendable {
  var enabled: Bool
  var wakeUpTime: String
  var bedTime: String
  var notificationFrequency: String
  var customNotificationInterval: Double
}

struct HydraWidgetAppearance: Codable, Sendable {
  var primary: String
  var light: String
  var wave: Double
  var filledDrop: Bool
}

struct HydraWidgetSnapshot: Codable, Sendable {
  var epoch: String
  var date: String
  var consumed: Double
  var dailyGoal: Double
  var baseGoal: Double
  var onboarded: Bool
  var language: String
  var cups: [HydraWidgetCup]
  var notificationsEnabled: Bool
  var focusModeEnabled: Bool
  var wakeUpTime: String
  var bedTime: String
  var weekendReminderSchedule: HydraWeekendSchedule?
  var appearance: HydraWidgetAppearance?
  var waterUnit: String?
}

struct HydraExternalWaterEntry: Codable, Sendable {
  var id: String
  var epoch: String
  var amount: Double
  var timestamp: Double
  var goal: Double
  var source: String
}

struct HydraWidgetEnvelope: Codable, Sendable {
  var snapshot: HydraWidgetSnapshot?
  var entries: [HydraExternalWaterEntry] = []
  var handledActions: [String] = []
  var snoozedUntil: Double?
  var lastAddedAt: Double?
  var lastAddedAmount: Double?
}

enum HydraWidgetStoreError: Error {
  case unavailable, unconfigured, invalidAmount, full, io
}

enum HydraWidgetStore {
  static let groupID = "group.com.emirhanguler.hydra"
  static let widgetKind = "HydraWaterWidget"
  static let notificationCategory = "hydra-water-actions-v1"
  static let ounceNotificationCategory = "hydra-water-actions-oz-v1"
  static let addAction = "hydra-water-custom"
  static let snoozeAction = "hydra-water-snooze"
  static let entryURL = URL(string: "hydraapp:///?openWaterEntry=1")!

  static func logicalDate(_ date: Date = Date()) -> String {
    var calendar = Calendar(identifier: .gregorian)
    calendar.timeZone = .current
    let local = calendar.component(.hour, from: date) < 4
      ? calendar.date(byAdding: .day, value: -1, to: date)! : date
    let parts = calendar.dateComponents([.year, .month, .day], from: local)
    return String(format: "%04d-%02d-%02d", parts.year!, parts.month!, parts.day!)
  }

  // Lock a separate, stable inode: replacing the JSON atomically must not replace
  // the file used by flock. App and extension therefore cannot overwrite a tap.
  private static func transaction<T>(_ update: (inout HydraWidgetEnvelope) throws -> T, write: Bool = true) throws -> T {
    guard let container = FileManager.default.containerURL(forSecurityApplicationGroupIdentifier: groupID) else {
      throw HydraWidgetStoreError.unavailable
    }
    let lockURL = container.appendingPathComponent("hydra-water.lock")
    let fileURL = container.appendingPathComponent("hydra-water-v1.json")
    let descriptor = open(lockURL.path, O_CREAT | O_RDWR, S_IRUSR | S_IWUSR)
    guard descriptor >= 0 else { throw HydraWidgetStoreError.io }
    defer { close(descriptor) }
    guard flock(descriptor, LOCK_EX) == 0 else { throw HydraWidgetStoreError.io }
    defer { flock(descriptor, LOCK_UN) }
    var envelope: HydraWidgetEnvelope
    if FileManager.default.fileExists(atPath: fileURL.path) {
      // A read/decode failure is NOT a new user. Never overwrite damaged data.
      envelope = try JSONDecoder().decode(HydraWidgetEnvelope.self, from: Data(contentsOf: fileURL))
    } else { envelope = HydraWidgetEnvelope() }
    let value = try update(&envelope)
    if write {
      try JSONEncoder().encode(envelope).write(to: fileURL, options: [.atomic, .completeFileProtectionUntilFirstUserAuthentication])
    }
    return value
  }

  static func read() throws -> HydraWidgetEnvelope {
    try transaction({ $0 }, write: false)
  }

  static func publish(_ snapshot: HydraWidgetSnapshot, acknowledged: [String]) throws {
    try transaction { envelope in
      if envelope.snapshot?.epoch != snapshot.epoch {
        // Explicit app reset invalidates every old widget/notification event.
        envelope.entries = []
        envelope.handledActions = []
        envelope.snoozedUntil = nil
        envelope.lastAddedAt = nil
        envelope.lastAddedAmount = nil
      } else {
        let acknowledged = Set(acknowledged)
        envelope.entries.removeAll { acknowledged.contains($0.id) }
      }
      envelope.snapshot = snapshot
    }
    WidgetCenter.shared.reloadTimelines(ofKind: widgetKind)
  }

  @discardableResult
  static func append(amount: Double, id: String, source: String, expectedEpoch: String? = nil) throws -> Bool {
    guard amount.isFinite, amount >= 1, amount <= 5000 else { throw HydraWidgetStoreError.invalidAmount }
    let added: Bool = try transaction { envelope in
      guard let snapshot = envelope.snapshot, snapshot.onboarded,
        expectedEpoch == nil || expectedEpoch == snapshot.epoch else { throw HydraWidgetStoreError.unconfigured }
      if envelope.handledActions.contains(id) || envelope.entries.contains(where: { $0.id == id }) { return false }
      guard envelope.entries.count < 10000 else { throw HydraWidgetStoreError.full }
      let now = Date()
      let goal = snapshot.date == logicalDate(now) ? snapshot.dailyGoal : snapshot.baseGoal
      envelope.entries.append(HydraExternalWaterEntry(id: id, epoch: snapshot.epoch, amount: amount,
        timestamp: now.timeIntervalSince1970 * 1000, goal: goal, source: source))
      envelope.lastAddedAt = now.timeIntervalSince1970
      envelope.lastAddedAmount = amount
      envelope.handledActions.append(id)
      if envelope.handledActions.count > 2048 { envelope.handledActions.removeFirst(envelope.handledActions.count - 2048) }
      return true
    }
    WidgetCenter.shared.reloadTimelines(ofKind: widgetKind)
    stopTodaysRemindersIfComplete()
    return added
  }

  static func totals(_ envelope: HydraWidgetEnvelope, at now: Date = Date()) -> (consumed: Double, goal: Double) {
    guard let snapshot = envelope.snapshot else { return (0, 0) }
    let date = logicalDate(now)
    let base = snapshot.date == date ? snapshot.consumed : 0
    let pending = envelope.entries.filter {
      $0.epoch == snapshot.epoch && logicalDate(Date(timeIntervalSince1970: $0.timestamp / 1000)) == date
    }.reduce(0) { $0 + $1.amount }
    return (base + pending, snapshot.date == date ? snapshot.dailyGoal : snapshot.baseGoal)
  }

  static func parseAmount(_ raw: String, waterUnit: String = "ml") -> Double? {
    let text = raw.trimmingCharacters(in: .whitespacesAndNewlines)
    guard text.range(of: #"^\d+(?:[.,]\d{1,2})?$"#, options: .regularExpression) != nil,
      let entered = Double(text.replacingOccurrences(of: ",", with: ".")), entered.isFinite else { return nil }
    let amount = waterUnit == "us-fl-oz" ? (entered * 29.5735295625 * 100).rounded() / 100 : entered
    guard amount >= 1, amount <= 5000 else { return nil }
    return amount
  }

  static func reminderAllowed(at date: Date, snapshot: HydraWidgetSnapshot) -> Bool {
    guard snapshot.notificationsEnabled && !snapshot.focusModeEnabled && snapshot.onboarded else { return false }
    let calendar = Calendar.current
    func clock(_ raw: String) -> Int? {
      let values = raw.split(separator: ":").compactMap { Int($0) }
      guard values.count == 2, (0...23).contains(values[0]), (0...59).contains(values[1]) else { return nil }
      return values[0] * 60 + values[1]
    }
    for offset in [-1, 0] {
      let anchor = calendar.date(byAdding: .day, value: offset, to: calendar.startOfDay(for: date))!
      let weekday = calendar.component(.weekday, from: anchor)
      let weekend = snapshot.weekendReminderSchedule
      let useWeekend = weekend?.enabled == true && (weekday == 1 || weekday == 7)
      guard let wake = clock(useWeekend ? weekend!.wakeUpTime : snapshot.wakeUpTime),
        let bed = clock(useWeekend ? weekend!.bedTime : snapshot.bedTime), wake != bed else { continue }
      let end = (bed < wake ? bed + 1440 : bed) - 60
      let endAnchor = calendar.date(byAdding: .day, value: end / 1440, to: anchor)!
      guard end > wake,
        let startDate = calendar.date(bySettingHour: wake / 60, minute: wake % 60, second: 0, of: anchor),
        let endDate = calendar.date(bySettingHour: (end % 1440) / 60, minute: end % 60, second: 0, of: endAnchor) else { continue }
      if date >= startDate && date < endDate { return true }
    }
    return false
  }

  static func snooze(_ request: UNNotificationRequest, deliveredAt: Date) throws {
    let envelope = try read()
    guard let snapshot = envelope.snapshot else { return }
    let recorded = Self.totals(envelope)
    guard recorded.goal <= 0 || recorded.consumed < recorded.goal else { return }
    let date = Date().addingTimeInterval(15 * 60)
    guard reminderAllowed(at: date, snapshot: snapshot), logicalDate(date) == logicalDate() else { return }
    let actionID = "snooze-" + request.identifier + "-" + String(Int64(deliveredAt.timeIntervalSince1970 * 1000))
    let shouldSchedule = try transaction { current in
      guard let latest = current.snapshot, latest.epoch == snapshot.epoch,
        reminderAllowed(at: date, snapshot: latest) else { return false }
      let latestTotals = Self.totals(current)
      guard latestTotals.goal <= 0 || latestTotals.consumed < latestTotals.goal else { return false }
      if current.handledActions.contains(actionID) { return false }
      current.snoozedUntil = date.timeIntervalSince1970 * 1000
      current.handledActions.append(actionID)
      if current.handledActions.count > 2048 { current.handledActions.removeFirst(current.handledActions.count - 2048) }
      return true
    }
    if !shouldSchedule { return }
    let content = UNMutableNotificationContent()
    content.title = snapshot.language == "tr" ? "Bir su molası 💧" : "A water break 💧"
    content.body = snapshot.language == "tr" ? "Küçük bir mola, birkaç yudum su. 💧" : "A little break, a few sips of water. 💧"
    content.sound = UNNotificationSound(named: UNNotificationSoundName(rawValue: "hydra_water_drop.wav"))
    content.categoryIdentifier = snapshot.waterUnit == "us-fl-oz" ? ounceNotificationCategory : notificationCategory
    content.userInfo = ["type": "reminder", "logicalDate": logicalDate(date), "snoozed": true,
      "snoozedUntil": date.timeIntervalSince1970 * 1000,
      "waterDataEpoch": snapshot.epoch]
    let identifier = request.identifier.hasPrefix("hydra-snooze-") ? request.identifier : "hydra-snooze-" + request.identifier
    let trigger = UNTimeIntervalNotificationTrigger(timeInterval: 15 * 60, repeats: false)
    let center = UNUserNotificationCenter.current()
    center.getPendingNotificationRequests { requests in
      let ids = requests.filter {
        guard ($0.content.userInfo["type"] as? String) == "reminder", $0.identifier != identifier,
          ($0.content.userInfo["waterDataEpoch"] as? String) == snapshot.epoch else { return false }
        if let trigger = $0.trigger as? UNCalendarNotificationTrigger, let next = trigger.nextTriggerDate() { return next < date }
        // Expo's DATE trigger is a UNTimeIntervalNotificationTrigger on iOS.
        if let trigger = $0.trigger as? UNTimeIntervalNotificationTrigger, let next = trigger.nextTriggerDate() { return next < date }
        return ($0.content.userInfo["snoozed"] as? Bool) == true
      }.map(\.identifier)
      center.removePendingNotificationRequests(withIdentifiers: ids)
      // Free the old request's slot before adding its replacement. If the
      // original was delivered while 64 later requests remained, keep at most
      // 63 here; the app refills the bounded queue on its next reconciliation.
      if requests.count - ids.count >= 64 {
        let removable = requests.filter { !ids.contains($0.identifier) && $0.identifier != identifier
          && ($0.content.userInfo["type"] as? String) == "reminder"
          && ($0.content.userInfo["waterDataEpoch"] as? String) == snapshot.epoch }
        if let furthest = removable.max(by: {
          func next(_ request: UNNotificationRequest) -> Date {
            if let trigger = request.trigger as? UNCalendarNotificationTrigger { return trigger.nextTriggerDate() ?? .distantPast }
            if let trigger = request.trigger as? UNTimeIntervalNotificationTrigger { return trigger.nextTriggerDate() ?? .distantPast }
            return .distantPast
          }
          return next($0) < next($1)
        }) { center.removePendingNotificationRequests(withIdentifiers: [furthest.identifier]) }
      }
      center.add(UNNotificationRequest(identifier: identifier, content: content, trigger: trigger))
    }
    // Replace this reminder; do not keep a second copy visible beside the snooze.
    UNUserNotificationCenter.current().removeDeliveredNotifications(withIdentifiers: [request.identifier])
  }

  static func stopTodaysRemindersIfComplete() {
    guard let envelope = try? read() else { return }
    let recorded = Self.totals(envelope)
    guard recorded.goal > 0 && recorded.consumed >= recorded.goal else { return }
    let date = logicalDate()
    let center = UNUserNotificationCenter.current()
    center.getPendingNotificationRequests { requests in
      guard let latest = try? read() else { return }
      let currentTotals = Self.totals(latest)
      guard currentTotals.goal > 0 && currentTotals.consumed >= currentTotals.goal else { return }
      let ids = requests.filter { ($0.content.userInfo["type"] as? String) == "reminder"
        && ($0.content.userInfo["logicalDate"] as? String) == date }.map(\.identifier)
      center.removePendingNotificationRequests(withIdentifiers: ids)
    }
  }
}
