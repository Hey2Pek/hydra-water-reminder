import ExpoModulesCore
import ExpoNotifications
import UIKit
import UserNotifications

// Register before React/JS starts, so text-input actions also persist when the
// system wakes a terminated app. Do not replace Expo's notification delegate.
public final class HydraNotificationSubscriber: ExpoAppDelegateSubscriber {
  private let delegate = HydraWaterNotificationDelegate()
  public func application(_ application: UIApplication,
    didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]? = nil) -> Bool {
    NotificationCenterManager.shared.addDelegate(delegate)
    return false
  }
}

private final class HydraWaterNotificationDelegate: NSObject, NotificationDelegate {
  func didReceive(_ response: UNNotificationResponse, completionHandler: @escaping () -> Void) -> Bool {
    let request = response.notification.request
    guard [HydraWidgetStore.notificationCategory, HydraWidgetStore.ounceNotificationCategory].contains(request.content.categoryIdentifier),
      response.actionIdentifier == HydraWidgetStore.addAction || response.actionIdentifier == HydraWidgetStore.snoozeAction else { return false }
    do {
      let envelope = try HydraWidgetStore.read()
      guard let snapshot = envelope.snapshot, snapshot.onboarded,
        request.content.userInfo["waterDataEpoch"] as? String == snapshot.epoch else { return true }
      if response.actionIdentifier == HydraWidgetStore.addAction {
        guard let text = (response as? UNTextInputNotificationResponse)?.userText,
          let amount = HydraWidgetStore.parseAmount(text, waterUnit: request.content.categoryIdentifier == HydraWidgetStore.ounceNotificationCategory ? "us-fl-oz" : "ml") else {
          feedback(tr: snapshot.language == "tr", invalid: true, ounces: request.content.categoryIdentifier == HydraWidgetStore.ounceNotificationCategory)
          return true
        }
        let delivery = String(Int64(response.notification.date.timeIntervalSince1970 * 1000))
        try HydraWidgetStore.append(amount: amount, id: "notification-" + request.identifier + "-" + delivery,
          source: "notification", expectedEpoch: snapshot.epoch)
        UNUserNotificationCenter.current().removeDeliveredNotifications(withIdentifiers: [request.identifier])
      } else { try HydraWidgetStore.snooze(request, deliveredAt: response.notification.date) }
      NotificationCenter.default.post(name: NSNotification.Name("HydraWaterJournalChanged"), object: nil)
    } catch {
      let tr = (try? HydraWidgetStore.read().snapshot?.language) == "tr"
      feedback(tr: tr, invalid: false)
    }
    // NotificationCenterManager invokes the system completion after offering
    // the response to all delegates; do not call the same completion twice here.
    return true
  }

  private func feedback(tr: Bool, invalid: Bool, ounces: Bool = false) {
    let content = UNMutableNotificationContent()
    content.title = invalid ? (tr ? "Miktarı kontrol edin" : "Check the amount")
      : (tr ? "Su kaydı eklenemedi" : "Couldn’t save water")
    content.body = invalid
      ? (ounces ? (tr ? "Geçerli bir miktar girin (US fl oz) veya uygulamadan ekleyin." : "Enter a valid amount in US fl oz, or add it in the app.") : (tr ? "1–5000 ml arasında bir sayı yazın. Dilerseniz uygulamadan ekleyin." : "Enter a number from 1–5000 ml, or add it in the app."))
      : (tr ? "Uygulamayı açıp tekrar deneyin. Su eklenmedi." : "Open the app and try again. No water was added.")
    content.userInfo = ["openWaterEntry": true]
    UNUserNotificationCenter.current().add(UNNotificationRequest(identifier: "hydra-water-entry-feedback", content: content, trigger: nil))
  }
}
