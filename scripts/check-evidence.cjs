require('dotenv').config({ quiet: true });
const fs = require('node:fs');
const path = require('node:path');
const { unzipSync } = require('fflate');

const secrets = new Set([process.env.FLM_EMAIL, process.env.FLM_PASSWORD].filter(Boolean));
function collectTokens(object) {
  if (!object || typeof object !== 'object') return;
  for (const [key, value] of Object.entries(object)) {
    if (typeof value === 'string' && /token|password|email|secret|session|authorization/i.test(key) && value.length >= 8) secrets.add(value);
    if (typeof value === 'object') collectTokens(value);
  }
}
if (fs.existsSync('.auth/account.json')) {
  const state = JSON.parse(fs.readFileSync('.auth/account.json', 'utf8'));
  for (const cookie of state.cookies) if (cookie.value.length >= 8) secrets.add(cookie.value);
  for (const origin of state.origins) for (const item of origin.localStorage) {
    if (/token|secret|session/i.test(item.name) && item.value.length >= 8) secrets.add(item.value);
    try { collectTokens(JSON.parse(item.value)); } catch { /* Not JSON. */ }
  }
}

let files = 0;
function scan(bytes, label, depth = 0) {
  if (depth > 5) throw new Error('Evidence archive nesting exceeded the privacy check limit.');
  for (const secret of secrets) {
    for (const variant of [secret, JSON.stringify(secret).slice(1, -1), encodeURIComponent(secret)]) {
      if (Buffer.from(bytes).includes(Buffer.from(variant))) throw new Error(`Private credential found in ${label}. Do not share evidence.`);
    }
  }
  if (bytes[0] === 0x50 && bytes[1] === 0x4b && bytes[2] === 3 && bytes[3] === 4) {
    for (const [name, content] of Object.entries(unzipSync(bytes))) {
      if (name.endsWith('.network') && content.length) throw new Error('Network data found in trace. Do not share evidence.');
      if (name.endsWith('.trace') && Buffer.from(content).includes(Buffer.from('"type":"frame-snapshot"'))) throw new Error('DOM snapshots found in trace. Do not share evidence.');
      scan(content, `${label}/${name}`, depth + 1);
    }
  }
  const text = Buffer.from(bytes).toString('utf8');
  for (const match of text.matchAll(/data:application\/zip;base64,([A-Za-z0-9+/=]+)/g)) scan(Buffer.from(match[1], 'base64'), `${label}/embedded-report`, depth + 1);
}
function walk(directory) {
  if (!fs.existsSync(directory)) return;
  if (fs.statSync(directory).isFile()) { scan(fs.readFileSync(directory), directory); files++; return; }
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    const file = path.join(directory, entry.name);
    if (entry.name === '.auth' || entry.name.startsWith('.env')) throw new Error('Private file found inside evidence.');
    if (entry.isDirectory()) walk(file);
    else { scan(fs.readFileSync(file), file); files++; }
  }
}
try {
  const targets = process.argv.slice(2);
  for (const target of targets.length ? targets : ['playwright-report', 'test-results']) walk(target);
  console.log(`Evidence privacy check passed (${files} files, including archive contents). Login credentials and saved auth values were not found.`);
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
