Pod::Spec.new do |s|
  s.name           = 'HydraWidgets'
  s.version        = '1.0.0'
  s.summary        = 'Hydra widget and notification water journal'
  s.description    = 'Atomic local App Group water events, shared with WidgetKit.'
  s.author         = 'Emirhan Güler'
  s.homepage       = 'https://docs.expo.dev/modules/'
  s.platforms      = {
    :ios => '16.4'
  }
  s.source         = { git: '' }
  s.static_framework = true

  s.dependency 'ExpoModulesCore'
  s.dependency 'ExpoNotifications'
  s.swift_version = '5.9'
  s.frameworks = 'WidgetKit', 'UserNotifications'

  # Swift/Objective-C compatibility
  s.pod_target_xcconfig = {
    'DEFINES_MODULE' => 'YES',
  }

  s.source_files = "**/*.{h,m,mm,swift,hpp,cpp}"
end
