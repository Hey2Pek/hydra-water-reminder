'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const semver = require('semver');
const manifest = require('../package.json');
const lock = require('../package-lock.json');

function validateWasmPeers(packages) {
  const wasm = packages['node_modules/@napi-rs/wasm-runtime'];
  assert.ok(wasm, 'The optional WASM runtime must remain represented in the lockfile');
  for (const name of ['@emnapi/core', '@emnapi/runtime']) {
    const entry = packages[`node_modules/${name}`];
    assert.ok(entry, `Missing root WASM peer: ${name}`);
    assert.ok(semver.satisfies(entry.version, wasm.peerDependencies[name]), `${name} must satisfy the WASM runtime peer range`);
    assert.match(entry.resolved, /^https:\/\/registry\.npmjs\.org\//);
    assert.match(entry.integrity, /^sha512-/);
  }
}

test('root manifest and lockfile agree on the release and direct dependencies', () => {
  assert.equal(lock.version, manifest.version);
  assert.equal(lock.packages[''].version, manifest.version);
  assert.deepEqual(lock.packages[''].dependencies, manifest.dependencies);
  assert.deepEqual(lock.packages[''].devDependencies, manifest.devDependencies);
});

test('optional WASM peer records are complete for npm 12 clean installation', () => {
  validateWasmPeers(lock.packages);
});

for (const name of ['@emnapi/core', '@emnapi/runtime']) {
  test(`regression check rejects the original missing ${name} record`, () => {
    const incomplete = { ...lock.packages };
    delete incomplete[`node_modules/${name}`];
    assert.throws(() => validateWasmPeers(incomplete), /Missing root WASM peer/);
  });
}
