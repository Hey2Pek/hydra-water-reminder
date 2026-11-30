'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const { generateKeyPairSync } = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');

test('install-time security checks pass', () => {
  execFileSync(process.execPath, [path.join(__dirname, 'verify-security-patches.cjs')], { cwd: root });
});

test('iOS continues selecting the Hydra PNG through the shared icon configuration', () => {
  const config = require('../app.json').expo;
  const { getIcons } = require('@expo/prebuild-config/build/plugins/icons/withIosIcons');
  assert.equal(getIcons(config), './assets/branding/hydra-icon.png');
  assert.equal(config.ios.bundleIdentifier, 'com.emirhanguler.hydra');
});

test('patched URI scanner preserves valid URL, Turkish, plus and array semantics', () => {
  const decode = require('decode-uri-component');
  const query = require('query-string');
  assert.equal(decode('%C4%B0stanbul%20%F0%9F%92%A7'), 'İstanbul 💧');
  assert.equal(decode('%ZZ'), '%ZZ');
  assert.equal(decode('%FE%FF'), '��');
  assert.equal(decode('%C2'), '�');
  assert.throws(() => decode(42), TypeError);
  assert.deepEqual({ ...query.parse('city=%C4%B0stanbul&label=a+b&items=x&items=y') }, {
    city: 'İstanbul', label: 'a b', items: ['x', 'y'],
  });
  const value = { city: 'İstanbul', name: 'a+b', amount: '250' };
  assert.deepEqual({ ...query.parse(query.stringify(value)) }, value);
});

test('malformed URI runs complete in a bounded child process', () => {
  // Do not time an untrusted parser in the main test process: a regression
  // must fail on timeout, not hang the whole suite/build indefinitely.
  const code = `const d=require('decode-uri-component');const q=require('query-string');
    for(const n of [1000,10000,50000]){const s=('%80%41').repeat(n);d(s);q.parse('x='+s);}
    process.stdout.write('done');`;
  assert.equal(execFileSync(process.execPath, ['-e', code], { cwd: root, timeout: 5000 }).toString(), 'done');
});

test('URI 0.5.1 decodes distinct malformed runs without quadratic global rescans', () => {
  const code = `const d=require('decode-uri-component');
    const input=Array.from({length:20000},(_,i)=>'%80'+Array.from(i.toString(36)).map(c=>'%'+c.charCodeAt(0).toString(16)).join('')).join('-');
    const out=d(input);if(!out.includes('%800')||!out.includes('%80ff'))process.exit(2);process.stdout.write('done');`;
  assert.equal(execFileSync(process.execPath, ['--max-old-space-size=64','-e', code], { cwd: root, timeout: 5000 }).toString(), 'done');
});

test('SDK 57 removes image-size and both Metro copies read the real app PNG asset', () => {
  const installed = require('../package-lock.json').packages;
  assert.equal(Object.keys(installed).some(file => /(?:^|\/)node_modules\/image-size$/.test(file)), false);
  const data = fs.readFileSync(path.join(root, 'assets/branding/hydra-icon.png'));
  for (const location of ['node_modules/metro','node_modules/@expo/metro/node_modules/metro']) {
    const assets = require(path.join(root, location, 'src/Assets.js'));
    assert.deepEqual(assets.getAssetSize('png', data, 'hydra-icon.png'), { width:1254,height:1254 });
  }
});

test('React Native uses a Hermes version newer than the memory-regression fix', () => {
  const properties = fs.readFileSync(path.join(root,'node_modules/react-native/sdks/hermes-engine/version.properties'),'utf8');
  const version = properties.match(/^HERMES_V1_VERSION_NAME=(.+)$/m)?.[1].trim();
  assert.ok(version && require('semver').gte(version, '250829098.0.16'));
});

test('Xcode UUID generation and patched UUID buffer bounds remain compatible', () => {
  const xcode = require('xcode');
  const project = xcode.project('not-read.pbxproj');
  project.hash = { project: { objects: {} } };
  assert.match(project.generateUuid(), /^[0-9A-F]{24}$/);
  const uuid = require(require.resolve('uuid', { paths:[path.join(root,'node_modules/xcode')] }));
  assert.equal(uuid.validate(uuid.v4()), true);
  assert.throws(() => uuid.v5('test', uuid.v5.DNS, new Uint8Array(1)), RangeError);
});

test('legacy YAML CLI still works after removing vulnerable sprintf dependency', () => {
  const yaml = require.resolve('js-yaml', { paths:[path.join(root,'node_modules/@istanbuljs/load-nyc-config')] });
  const cli = path.join(path.dirname(yaml),'bin/js-yaml.js');
  const help = execFileSync(process.execPath,[cli,'--help'],{cwd:root,timeout:5000}).toString();
  assert.match(help,/usage:/);
  const json = execFileSync(process.execPath,[cli],{cwd:root,input:'water: 250\n',timeout:5000}).toString();
  assert.deepEqual(JSON.parse(json),{water:250});
});

test('braces ordinary patterns and shallow ASTs retain behavior', () => {
  const braces = require('braces');
  assert.deepEqual(braces.expand('src/{app,core}/*.{ts,tsx}'), ['src/app/*.ts','src/app/*.tsx','src/core/*.ts','src/core/*.tsx']);
  assert.equal(braces.compile('a/{b,c}/d'),'a/(b|c)/d');
  const ast = braces.parse('a/{b,c}/d');
  assert.equal(braces.stringify(ast),'a/{b,c}/d');
});

test('braces parser and all recursive walkers reject excessive nesting before overflow', () => {
  const braces = require('braces');
  for (const pattern of ['{'.repeat(2000)+'a,b'+'}'.repeat(2000), '('.repeat(2000)+'a'+')'.repeat(2000), '{'.repeat(2000)]) {
    assert.throws(()=>braces.parse(pattern), error=>error instanceof SyntaxError && /security limit/.test(error.message));
  }
  const ast = () => {
    let node = {type:'text',value:'x'};
    for(let i=0;i<200;i++) node={type:'root',nodes:[node]};
    return node;
  };
  for (const walk of [braces.compile,braces.expand,braces.stringify]) {
    assert.throws(()=>walk(ast()), error=>error instanceof SyntaxError && /security limit/.test(error.message));
  }
});

test('RSA accepts valid signatures and rejects nested extra DigestAlgorithm elements', () => {
  const forge = require('node-forge');
  const { privateKey, publicKey } = generateKeyPairSync('rsa', { modulusLength:1024, publicExponent:3,
    privateKeyEncoding:{type:'pkcs1',format:'pem'},publicKeyEncoding:{type:'pkcs1',format:'pem'} });
  const priv = forge.pki.privateKeyFromPem(privateKey), pub = forge.pki.publicKeyFromPem(publicKey);
  const md = forge.md.sha256.create().update('Hydra security regression');
  const digest = md.digest().getBytes();
  assert.equal(pub.verify(digest,priv.sign(md)),true);
  const a=forge.asn1;
  const makeInfo = (withNull, extra) => a.create(a.Class.UNIVERSAL,a.Type.SEQUENCE,true,[
    a.create(a.Class.UNIVERSAL,a.Type.SEQUENCE,true,[
      a.create(a.Class.UNIVERSAL,a.Type.OID,false,a.oidToDer(forge.oids.sha256).getBytes()),
      ...(withNull?[a.create(a.Class.UNIVERSAL,a.Type.NULL,false,'')]:[]),
      ...(extra?[a.create(a.Class.UNIVERSAL,a.Type.OCTETSTRING,false,'unexpected')]:[]),
    ]),a.create(a.Class.UNIVERSAL,a.Type.OCTETSTRING,false,digest),
  ]);
  for(const withNull of [true,false]) {
    const good = priv.sign(a.toDer(makeInfo(withNull,false)).getBytes(),'NONE');
    assert.equal(pub.verify(digest,good),true);
    const bad = priv.sign(a.toDer(makeInfo(withNull,true)).getBytes(),'NONE');
    assert.throws(()=>pub.verify(digest,bad),/DigestInfo/);
  }
});
