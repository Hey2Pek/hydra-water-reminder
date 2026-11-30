'use strict';
// Both binaries compile this Foundation-only source. Keep one canonical file.
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const source = path.join(root, 'modules/hydra-widgets/ios/HydraWidgetStore.swift');
const destination = path.join(root, 'targets/hydra-widgets/HydraWidgetStore.swift');
fs.mkdirSync(path.dirname(destination), { recursive: true });
const content = fs.readFileSync(source);
if (!fs.existsSync(destination) || !fs.readFileSync(destination).equals(content)) fs.writeFileSync(destination, content);
