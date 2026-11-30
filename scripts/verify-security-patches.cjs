'use strict';

// Fail closed: npm ci / EAS must not silently ship unpatched dependencies.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const requiredNode = require('../package.json').engines.node;
assert.ok(require('semver').satisfies(process.versions.node, requiredNode),
  `Node ${process.versions.node} is too old for the current React Native tooling; use ${requiredNode}.`);
const read = file => fs.readFileSync(path.join(root, 'node_modules', file), 'utf8');
const version = name => JSON.parse(read(name + '/package.json')).version;

assert.equal(version('decode-uri-component'), '0.5.1');
const installed = require('../package-lock.json').packages;
assert.ok(!Object.keys(installed).some(file => /(?:^|\/)node_modules\/image-size$/.test(file)),
  'The obsolete image-size dependency must not return to the SDK 57 toolchain.');
assert.equal(version('argparse'), '2.0.1');
assert.equal(version('node-forge'), '1.4.2');
assert.equal(version('braces'), '3.0.3');
assert.equal(typeof require('decode-uri-component'), 'function');
assert.equal(require('query-string').parse('city=%C4%B0stanbul&space=a+b').city, 'İstanbul');
assert.equal(require('query-string').parse('space=a+b').space, 'a b');
assert.match(read('node-forge/lib/rsa.js'), /require a canonical DER DigestInfo/);
for (const file of ['parse', 'compile', 'expand', 'stringify']) {
  assert.match(read('braces/lib/' + file + '.js'), /Brace nesting exceeds security limit \(128\)/);
}
assert.throws(() => require('braces').compile('{'.repeat(200) + 'a,b' + '}'.repeat(200)), /security limit/);
assert.equal(require(require.resolve('uuid', { paths: [path.join(root, 'node_modules/xcode')] })).v4().length, 36);
// Apple Targets must not reintroduce the legacy XML parser/UUID toolchain.
for (const [location, metadata] of Object.entries(installed)) {
  if (location.endsWith('/node_modules/@expo/plist') || location === 'node_modules/@expo/plist') {
    assert.equal(metadata.version, '0.8.1', 'Apple Targets must use the SDK-compatible plist override.');
  }
  if (location.endsWith('/node_modules/@xmldom/xmldom') || location === 'node_modules/@xmldom/xmldom') {
    assert.notEqual(metadata.version, '0.7.13', 'The obsolete XML parser must not return with widget tooling.');
  }
}
const widgetToolRoot = path.dirname(require.resolve('@bacons/xcode'));
assert.equal(require(require.resolve('uuid', { paths: [widgetToolRoot] })).v4().length, 36);
console.log('Security dependency versions and required patches verified.');
