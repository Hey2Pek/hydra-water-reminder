Pod::Spec.new do |s|
  s.name           = 'HydraWeather'
  s.version        = '1.0.0'
  s.summary        = 'Native Apple Weather and city search for Hydra'
  s.description    = 'Foreground WeatherKit observations and MapKit city lookup; no REST credentials.'
  s.author         = 'Emirhan Güler'
  s.homepage       = 'https://docs.expo.dev/modules/'
  s.platforms      = {
    :ios => '16.4'
  }
  s.source         = { git: '' }
  s.static_framework = true
  s.swift_version = '5.9'
  s.frameworks = 'WeatherKit', 'MapKit', 'CoreLocation'

  s.dependency 'ExpoModulesCore'

  # Swift/Objective-C compatibility
  s.pod_target_xcconfig = {
    'DEFINES_MODULE' => 'YES',
  }

  s.source_files = "**/*.{h,m,mm,swift,hpp,cpp}"
end
