import WidgetKit
import SwiftUI
import AppIntents

@available(iOS 17.0, *)
struct AddHydraWaterIntent: AppIntent {
  static var title: LocalizedStringResource = "Log water"
  static var openAppWhenRun: Bool = false
  static var isDiscoverable: Bool = false
  @Parameter(title: "Amount (ml)") var amount: Double
  @Parameter(title: "Data version") var epoch: String
  init() { amount = 250; epoch = "" }
  init(amount: Double, epoch: String) { self.amount = amount; self.epoch = epoch }

  func perform() async throws -> some IntentResult {
    try HydraWidgetStore.append(amount: amount, id: "widget-" + UUID().uuidString,
      source: "widget", expectedEpoch: epoch)
    return .result()
  }
}

private enum HydraWidgetColors {
  static let blue = Color(red: 27 / 255.0, green: 96 / 255.0, blue: 209 / 255.0)
  static let ice = Color(red: 235 / 255.0, green: 242 / 255.0, blue: 252 / 255.0)
  static let ink = Color(red: 28 / 255.0, green: 39 / 255.0, blue: 56 / 255.0)
  static let sky = Color(red: 92 / 255.0, green: 186 / 255.0, blue: 242 / 255.0)
}

private struct WaterWave: Shape {
  var progress: Double
  var phase: Double
  var amplitude: Double = 3
  func path(in rect: CGRect) -> Path {
    let level = rect.height * CGFloat(1 - min(1, max(0, progress)))
    var path = Path()
    path.move(to: CGPoint(x: 0, y: rect.height))
    path.addLine(to: CGPoint(x: 0, y: level))
    for step in 0...40 {
      let x = rect.width * CGFloat(step) / 40
      let y = level + CGFloat(sin(Double(step) / 40 * .pi * 2 + phase) * amplitude)
      path.addLine(to: CGPoint(x: x, y: y))
    }
    path.addLine(to: CGPoint(x: rect.width, y: rect.height))
    path.closeSubpath()
    return path
  }
}

struct HydraWaterEntry: TimelineEntry {
  var date: Date
  var envelope: HydraWidgetEnvelope
}

struct HydraWaterProvider: TimelineProvider {
  func placeholder(in context: Context) -> HydraWaterEntry {
    HydraWaterEntry(date: Date(), envelope: HydraWidgetEnvelope())
  }
  func getSnapshot(in context: Context, completion: @escaping (HydraWaterEntry) -> Void) {
    completion(HydraWaterEntry(date: Date(), envelope: (try? HydraWidgetStore.read()) ?? HydraWidgetEnvelope()))
  }
  func getTimeline(in context: Context, completion: @escaping (Timeline<HydraWaterEntry>) -> Void) {
    let now = Date()
    let envelope = (try? HydraWidgetStore.read()) ?? HydraWidgetEnvelope()
    let calendar = Calendar.current
    let boundary = calendar.nextDate(after: now, matching: DateComponents(hour: 4, minute: 0, second: 0), matchingPolicy: .nextTime)!
    // A scheduled 04:00 entry resets the displayed day even if iOS defers reload.
    var entries = [HydraWaterEntry(date: now, envelope: envelope), HydraWaterEntry(date: boundary, envelope: envelope)]
    if let added = envelope.lastAddedAt {
      let expires = Date(timeIntervalSince1970: added + 120)
      if expires > now && expires < boundary { entries.append(HydraWaterEntry(date: expires, envelope: envelope)) }
    }
    entries.sort { $0.date < $1.date }
    completion(Timeline(entries: entries, policy: .after(boundary)))
  }
}

struct HydraWaterWidgetView: View {
  let entry: HydraWaterEntry
  @Environment(\.widgetFamily) private var family
  @Environment(\.colorScheme) private var colorScheme
  @Environment(\.widgetRenderingMode) private var renderingMode
  private var snapshot: HydraWidgetSnapshot? { entry.envelope.snapshot }
  private func color(_ hex: String?, fallback: Color) -> Color {
    guard let hex, hex.count == 7, hex.first == "#", let value = UInt32(hex.dropFirst(), radix: 16) else { return fallback }
    return Color(red: Double((value >> 16) & 255) / 255, green: Double((value >> 8) & 255) / 255, blue: Double(value & 255) / 255)
  }
  private var waterColor: Color { color(snapshot?.appearance?.primary, fallback: HydraWidgetColors.blue) }
  private var waterLight: Color { color(snapshot?.appearance?.light, fallback: HydraWidgetColors.sky) }
  private var accent: Color { colorScheme == .dark ? waterLight : waterColor }
  private var ounces: Bool { snapshot?.waterUnit == "us-fl-oz" }
  private var unit: String { ounces ? "US fl oz" : "ml" }
  private func volume(_ ml: Double) -> String { number(ounces ? ml / 29.5735295625 : ml) }
  private var savedRecently: Bool {
    guard let at = entry.envelope.lastAddedAt, let amount = entry.envelope.lastAddedAmount,
      amount > 0, HydraWidgetStore.logicalDate(Date(timeIntervalSince1970: at)) == HydraWidgetStore.logicalDate(entry.date) else { return false }
    return entry.date.timeIntervalSince1970 >= at && entry.date.timeIntervalSince1970 < at + 120
  }
  private var savedText: String { (tr ? "Eklendi: " : "Added: ") + volume(entry.envelope.lastAddedAmount ?? 0) + " " + unit }
  private var dropSymbol: String { snapshot?.appearance?.filledDrop == true ? "drop.fill" : "drop" }
  private var waveAmplitude: Double { min(5, max(1, (snapshot?.appearance?.wave ?? 0.05) * 60)) }
  private var tr: Bool { snapshot?.language == "tr" }
  private var totals: (consumed: Double, goal: Double) { HydraWidgetStore.totals(entry.envelope, at: entry.date) }
  private var progress: Double { totals.goal > 0 ? min(1, max(0, totals.consumed / totals.goal)) : 0 }
  private var labelColor: Color { renderingMode == .fullColor && colorScheme == .light ? HydraWidgetColors.ink : .primary }
  private func number(_ value: Double) -> String {
    let formatter = NumberFormatter()
    formatter.locale = Locale(identifier: tr ? "tr_TR" : "en_US")
    formatter.numberStyle = .decimal
    formatter.usesGroupingSeparator = false
    formatter.maximumFractionDigits = ounces ? 1 : 2
    return formatter.string(from: NSNumber(value: value)) ?? String(value)
  }

  private func waterCircle(size: CGFloat) -> some View {
    ZStack {
      Circle().fill(waterColor.opacity(0.08))
      WaterWave(progress: progress, phase: 1, amplitude: waveAmplitude).fill(waterLight.opacity(0.32))
      WaterWave(progress: progress, phase: 3.5, amplitude: waveAmplitude).fill(waterColor.opacity(0.48))
      VStack(spacing: 0) {
        Text(volume(totals.consumed)).font(.system(size: size > 80 ? 27 : 20, weight: .bold, design: .rounded)).lineLimit(1).minimumScaleFactor(0.55)
        Text(unit).font(.system(size: 10, weight: .medium))
      }.foregroundStyle(labelColor).padding(4)
    }
    .frame(width: size, height: size).clipShape(Circle())
    .overlay(Circle().stroke(HydraWidgetColors.blue.opacity(0.18), lineWidth: 1))
    .accessibilityElement(children: .ignore)
    .accessibilityLabel("\(volume(totals.consumed)) \(unit)")
  }

  @ViewBuilder private func quickCup(_ cup: HydraWidgetCup) -> some View {
    if #available(iOS 17.0, *), let snapshot {
      Button(intent: AddHydraWaterIntent(amount: cup.amount, epoch: snapshot.epoch)) {
        Text("+\(volume(cup.amount)) \(unit)").font(.system(size: 12, weight: .semibold)).lineLimit(1).minimumScaleFactor(0.7)
      }
      .buttonStyle(.plain).foregroundStyle(accent)
      .padding(.horizontal, 9).frame(minHeight: 28)
      .background(accent.opacity(colorScheme == .dark ? 0.16 : 0.08), in: Capsule())
      .accessibilityLabel((tr ? "Su ekle: " : "Add water: ") + volume(cup.amount) + " " + unit)
    } else {
      Link(destination: HydraWidgetStore.entryURL) {
        Text(tr ? "Su ekle" : "Add water").font(.system(size: 12, weight: .semibold))
      }
    }
  }

  private var cups: [HydraWidgetCup] {
    let valid = snapshot?.cups.filter { $0.amount.isFinite && $0.amount >= 1 && $0.amount <= 5000 } ?? []
    return Array(valid.prefix(2))
  }

  @ViewBuilder private var content: some View {
    if snapshot?.onboarded != true {
      VStack(spacing: 8) {
        Image(systemName: "drop").font(.title).foregroundStyle(HydraWidgetColors.blue)
        Text("Hydra").font(.headline)
        Text(tr ? "Başlamak için uygulamayı açın" : "Open the app to get started").font(.caption).multilineTextAlignment(.center)
      }.foregroundStyle(labelColor)
    } else if family == .accessoryCircular {
      Gauge(value: progress) { Image(systemName: dropSymbol) } currentValueLabel: {
        Text(totals.goal > 0 ? "\(Int(progress * 100))%" : volume(totals.consumed))
      }.gaugeStyle(.accessoryCircular)
    } else if family == .accessoryRectangular {
      VStack(alignment: .leading, spacing: 3) {
        Label("Hydra", systemImage: dropSymbol).font(.caption.weight(.semibold))
        Text(totals.goal > 0 ? "\(volume(totals.consumed)) / \(volume(totals.goal)) \(unit)" : "\(volume(totals.consumed)) \(unit)").font(.headline).minimumScaleFactor(0.65)
        if totals.goal > 0 { ProgressView(value: progress) }
      }
    } else if family == .systemSmall {
      VStack(spacing: 5) {
        HStack { Image(systemName: dropSymbol); Text("Hydra").fontWeight(.semibold); Spacer(); if totals.goal > 0 { Text("\(Int(progress * 100))%").font(.system(size: 10, weight: .medium)) } }
          .font(.system(size: 12)).foregroundStyle(accent)
        waterCircle(size: 70)
        HStack(spacing: 6) {
          if let cup = cups.first { quickCup(cup) }
          Link(destination: HydraWidgetStore.entryURL) {
            Image(systemName: "plus").font(.system(size: 15, weight: .semibold)).frame(minWidth: 28, minHeight: 28)
          }.accessibilityLabel(tr ? "Miktar girerek su ekle" : "Add a custom amount of water")
        }.foregroundStyle(accent)
        if savedRecently { Label(savedText, systemImage: "checkmark.circle.fill").font(.system(size: 9, weight: .medium)).lineLimit(1).minimumScaleFactor(0.65).foregroundStyle(accent) }
      }
    } else {
      HStack(spacing: 14) {
        waterCircle(size: 94)
        VStack(alignment: .leading, spacing: 7) {
          Label(tr ? "Bugünkü suyunuz" : "Your water today", systemImage: dropSymbol).font(.system(size: 12, weight: .semibold)).foregroundStyle(accent)
          Text(totals.goal > 0 ? (tr ? "Hedef " : "Goal ") + "\(volume(totals.goal)) \(unit) · \(Int(progress * 100))%" : (tr ? "Hedefsiz takip" : "Tracking without a goal"))
            .font(.system(size: 13)).foregroundStyle(labelColor).lineLimit(1).minimumScaleFactor(0.7)
          HStack(spacing: 5) { ForEach(Array(cups.enumerated()), id: \.offset) { _, cup in quickCup(cup) } }
          Link(destination: HydraWidgetStore.entryURL) {
            Label(tr ? "Miktar gir" : "Custom amount", systemImage: "plus.circle").font(.system(size: 12, weight: .semibold))
          }.foregroundStyle(accent)
          if savedRecently { Label(savedText, systemImage: "checkmark.circle.fill").font(.system(size: 10, weight: .medium)).lineLimit(1).minimumScaleFactor(0.7).foregroundStyle(accent) }
        }
      }
    }
  }

  var body: some View {
    if #available(iOS 17.0, *) {
      content.containerBackground(for: .widget) {
        if colorScheme == .dark { Color(red: 0.08, green: 0.12, blue: 0.19) }
        else { LinearGradient(colors: [.white, HydraWidgetColors.ice], startPoint: .topLeading, endPoint: .bottomTrailing) }
      }.widgetURL(HydraWidgetStore.entryURL)
    } else {
      content.widgetURL(HydraWidgetStore.entryURL)
    }
  }
}

@main
struct HydraWaterWidget: Widget {
  let kind = HydraWidgetStore.widgetKind
  var body: some WidgetConfiguration {
    StaticConfiguration(kind: kind, provider: HydraWaterProvider()) { entry in HydraWaterWidgetView(entry: entry) }
      .configurationDisplayName("widget_title")
      .description("widget_description")
      .supportedFamilies([.systemSmall, .systemMedium, .accessoryCircular, .accessoryRectangular])
  }
}
