'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const root = path.resolve(__dirname, '..');

test('app and widget ship the same atomic journal source', () => {
  const canonical = fs.readFileSync(path.join(root, 'modules/hydra-widgets/ios/HydraWidgetStore.swift'), 'utf8');
  const widget = fs.readFileSync(path.join(root, 'targets/hydra-widgets/HydraWidgetStore.swift'), 'utf8');
  assert.equal(widget, canonical, 'Run node scripts/sync-widget-core.cjs after changing the canonical Swift core.');
  assert.match(canonical, /flock\(descriptor, LOCK_EX\)/);
  assert.match(canonical, /hydra-water\.lock/);
  assert.match(canonical, /\.atomic/);
  assert.doesNotMatch(canonical, /import ExpoModulesCore|import React/);
  assert.match(canonical, /Expo's DATE trigger is a UNTimeIntervalNotificationTrigger/);
  assert.match(canonical, /requests\.count - ids\.count >= 64/);
});

test('widget and app delegate subscriber are registered for native autolinking', () => {
  const moduleConfig = require('../modules/hydra-widgets/expo-module.config.json');
  assert.deepEqual(moduleConfig.apple.modules, ['HydraWidgetsModule']);
  assert.deepEqual(moduleConfig.apple.appDelegateSubscribers, ['HydraNotificationSubscriber']);
  const target = require('../targets/hydra-widgets/expo-target.config.js');
  const app = require('../app.json').expo;
  assert.deepEqual(target.entitlements['com.apple.security.application-groups'], app.ios.entitlements['com.apple.security.application-groups']);
  assert.equal(target.bundleIdentifier, '.widgets');
});

test('widget entry preserves the main app and shares the one-hour cutoff and US ounce scale', () => {
  const core = fs.readFileSync(path.join(root, 'modules/hydra-widgets/ios/HydraWidgetStore.swift'), 'utf8');
  const widget = fs.readFileSync(path.join(root, 'targets/hydra-widgets/HydraWaterWidget.swift'), 'utf8');
  const subscriber = fs.readFileSync(path.join(root, 'modules/hydra-widgets/ios/HydraNotificationSubscriber.swift'), 'utf8');
  const layout = fs.readFileSync(path.join(root, 'src/app/_layout.tsx'), 'utf8');
  assert.match(core, /hydraapp:\/\/\/\?openWaterEntry=1/);
  assert.match(layout, /anchor: '\(tabs\)'/);
  assert.match(core, /let end = \(bed < wake \? bed \+ 1440 : bed\) - 60/);
  assert.match(core, /29\.5735295625/); assert.match(widget, /29\.5735295625/);
  assert.match(subscriber, /ounceNotificationCategory/);
  assert.match(widget, /checkmark\.circle\.fill/);
  assert.match(core, /var waterUnit: String\?/);
});

test('EAS sees the widget extension and the matching App Group without building', () => {
  const raw = execFileSync(process.execPath, ['node_modules/expo/bin/cli', 'config', '--type', 'prebuild', '--json'], {
    cwd: root, encoding: 'utf8', timeout: 30000,
    env: { ...process.env, EXPO_NO_TELEMETRY: '1', CI: '1' },
  });
  const config = JSON.parse(raw);
  const widget = config.extra.eas.build.experimental.ios.appExtensions.find(item => item.targetName === 'HydraWidgetsExtension');
  assert.equal(widget.bundleIdentifier, 'com.emirhanguler.hydra.widgets');
  assert.deepEqual(widget.entitlements['com.apple.security.application-groups'], ['group.com.emirhanguler.hydra']);
});

test('Apple Targets resolves the compatible, patched plist and UUID tools', () => {
  const resolve = name => require.resolve(name, { paths: [path.dirname(require.resolve('@bacons/xcode'))] });
  const plistModule = require(resolve('@expo/plist'));
  const plist = plistModule.default ?? plistModule;
  const input = { Identifier: 'group.com.emirhanguler.hydra', Turkish: 'Su iç 💧', Enabled: true, Count: 330, Values: ['a','b'] };
  assert.deepEqual({ ...plist.parse(plist.build(input)) }, input);
  const settings = require('@bacons/xcode/settings');
  const settingsInput = { PreviewsEnabled: true, IDEWorkspaceSharedSettings_AutocreateContextsIfNeeded: false };
  assert.deepEqual(settings.parse(settings.build(settingsInput)), settingsInput);
  const uuid = require(resolve('uuid'));
  assert.match(uuid.v4(), /^[0-9a-f-]{36}$/);
  const lock = require('../package-lock.json').packages;
  for (const [key, value] of Object.entries(lock)) {
    if (key.endsWith('/node_modules/@expo/plist') || key === 'node_modules/@expo/plist') assert.equal(value.version, '0.8.1');
    if (key.endsWith('/node_modules/@xmldom/xmldom') || key === 'node_modules/@xmldom/xmldom') assert.notEqual(value.version, '0.7.13');
  }
});
