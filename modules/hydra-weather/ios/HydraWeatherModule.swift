import ExpoModulesCore
import CoreLocation
import MapKit
import WeatherKit

public class HydraWeatherModule: Module {
  @MainActor private static let requests = AppleWeatherRequests()

  public func definition() -> ModuleDefinition {
    Name("HydraWeather")

    AsyncFunction("currentWeather") { (id: String, latitude: Double, longitude: Double) async throws -> [String: Any] in
      let result = try await Self.requests.currentWeather(id: id, latitude: latitude, longitude: longitude)
      return result.dictionary
    }
    AsyncFunction("searchCity") { (id: String, city: String) async throws -> [String: Any] in
      let result = try await Self.requests.searchCity(id: id, city: city)
      return result.dictionary
    }
    AsyncFunction("cancelRequest") { (id: String) async in
      await Self.requests.cancel(id: id)
    }
  }
}

private final class CityNotFoundException: Exception, @unchecked Sendable {
  override var reason: String { "No matching city was found." }
}

private final class InvalidWeatherRequestException: Exception, @unchecked Sendable {
  override var reason: String { "Invalid weather request." }
}

private struct NativeWeatherResult: Sendable {
  let timestamp: Double
  let temperature: Double
  let humidity: Double
  let apparentTemperature: Double
  let markURL: String
  let legalPageURL: String

  var dictionary: [String: Any] {
    ["current": ["timestamp": timestamp, "temperature": temperature,
      "humidity": humidity, "apparentTemperature": apparentTemperature],
     "attribution": ["markURL": markURL, "legalPageURL": legalPageURL]]
  }
}

private struct NativeCityResult: Sendable {
  let latitude: Double
  let longitude: Double
  let locationName: String

  var dictionary: [String: Any] {
    ["latitude": latitude, "longitude": longitude, "locationName": locationName]
  }
}

// All mutable request bookkeeping is isolated to the main actor. Calls are async:
// neither WeatherKit nor MapKit network work blocks the UI thread.
@MainActor
private final class AppleWeatherRequests {
  private var weatherTasks: [String: Task<NativeWeatherResult, Error>] = [:]
  private var cityTasks: [String: Task<NativeCityResult, Error>] = [:]
  private var searches: [String: MKLocalSearch] = [:]
  private var cancelledIds: [String] = []
  private var attribution: WeatherAttribution?

  func cancel(id: String) {
    cancelledIds.append(id)
    if cancelledIds.count > 128 { cancelledIds.removeFirst(cancelledIds.count - 128) }
    searches[id]?.cancel()
    weatherTasks[id]?.cancel()
    cityTasks[id]?.cancel()
  }

  func currentWeather(id: String, latitude: Double, longitude: Double) async throws -> NativeWeatherResult {
    guard !cancelledIds.contains(id) else { throw CancellationError() }
    // Defense in depth: even a direct JS caller cannot send precise GPS here.
    let coordinate = CLLocationCoordinate2D(
      latitude: (latitude * 100).rounded() / 100,
      longitude: (longitude * 100).rounded() / 100
    )
    guard latitude.isFinite, longitude.isFinite, CLLocationCoordinate2DIsValid(coordinate) else {
      throw InvalidWeatherRequestException()
    }
    let task = Task { @MainActor in
      let service = WeatherService.shared
      let current = try await service.weather(
        for: CLLocation(latitude: coordinate.latitude, longitude: coordinate.longitude),
        including: .current
      )
      try Task.checkCancellation()
      let mark: WeatherAttribution
      if let cached = self.attribution { mark = cached }
      else {
        mark = try await service.attribution
        self.attribution = mark
      }
      try Task.checkCancellation()
      return NativeWeatherResult(
        timestamp: current.date.timeIntervalSince1970 * 1000,
        temperature: current.temperature.converted(to: .celsius).value,
        humidity: current.humidity * 100,
        apparentTemperature: current.apparentTemperature.converted(to: .celsius).value,
        markURL: mark.combinedMarkDarkURL.absoluteString,
        legalPageURL: mark.legalPageURL.absoluteString
      )
    }
    weatherTasks[id] = task
    defer { weatherTasks.removeValue(forKey: id) }
    return try await task.value
  }

  func searchCity(id: String, city: String) async throws -> NativeCityResult {
    guard !cancelledIds.contains(id) else { throw CancellationError() }
    let query = city.trimmingCharacters(in: .whitespacesAndNewlines)
    guard query.count >= 2, query.count <= 120 else {
      throw InvalidWeatherRequestException()
    }
    let request = MKLocalSearch.Request()
    request.naturalLanguageQuery = query
    request.resultTypes = [.address]
    let search = MKLocalSearch(request: request)
    searches[id] = search
    let task = Task { @MainActor in
      let response = try await search.start()
      try Task.checkCancellation()
      guard let item = response.mapItems.first else { throw CityNotFoundException() }
      let placemark = item.placemark
      let name = placemark.locality ?? placemark.subAdministrativeArea ?? item.name ?? query
      let parts = [name, placemark.administrativeArea, placemark.country]
        .compactMap { $0 }.reduce(into: [String]()) { result, part in
          if !result.contains(part) { result.append(part) }
        }
      return NativeCityResult(latitude: placemark.coordinate.latitude,
        longitude: placemark.coordinate.longitude, locationName: parts.joined(separator: ", "))
    }
    cityTasks[id] = task
    defer {
      cityTasks.removeValue(forKey: id)
      searches.removeValue(forKey: id)
    }
    return try await task.value
  }
}
