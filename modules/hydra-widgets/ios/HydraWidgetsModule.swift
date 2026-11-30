import ExpoModulesCore
import Foundation

public class HydraWidgetsModule: Module {
  private var observer: NSObjectProtocol?
  public func definition() -> ModuleDefinition {
    Name("HydraWidgets")
    Events("onWaterJournalChanged")
    OnCreate {
      self.observer = NotificationCenter.default.addObserver(forName: NSNotification.Name("HydraWaterJournalChanged"),
        object: nil, queue: .main) { [weak self] _ in self?.sendEvent("onWaterJournalChanged", [:]) }
    }
    OnDestroy { if let observer = self.observer { NotificationCenter.default.removeObserver(observer) } }
    Constant("supportsNativeActions") { true }
    AsyncFunction("getPendingEntries") { () throws -> String in
      let envelope = try HydraWidgetStore.read()
      let data: [String: Any] = ["entries": try JSONSerialization.jsonObject(with: JSONEncoder().encode(envelope.entries)),
        "epoch": envelope.snapshot?.epoch ?? "", "snoozedUntil": envelope.snoozedUntil ?? 0]
      return String(decoding: try JSONSerialization.data(withJSONObject: data), as: UTF8.self)
    }
    AsyncFunction("publish") { (json: String, acknowledged: [String]) throws in
      let snapshot = try JSONDecoder().decode(HydraWidgetSnapshot.self, from: Data(json.utf8))
      try HydraWidgetStore.publish(snapshot, acknowledged: acknowledged)
    }
  }
}
