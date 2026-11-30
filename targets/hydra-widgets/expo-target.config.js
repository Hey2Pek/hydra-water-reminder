/** @type {import('@bacons/apple-targets/app.plugin').Config} */
module.exports = {
  type: 'widget',
  name: 'HydraWidgetsExtension',
  displayName: 'Hydra',
  bundleIdentifier: '.widgets',
  deploymentTarget: '16.4',
  frameworks: ['WidgetKit', 'SwiftUI', 'AppIntents', 'UserNotifications'],
  entitlements: { 'com.apple.security.application-groups': ['group.com.emirhanguler.hydra'] },
};
