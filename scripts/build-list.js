#!/usr/bin/env node
// Builds data/trackers.json from MailTrackerBlocker's rules (BSD-3-Clause).
//
//   git clone --depth 1 https://github.com/apparition47/MailTrackerBlocker /tmp/mtb
//   node scripts/build-list.js /tmp/mtb
//
// The rules live in an Objective-C dictionary: @"Vendor": @[@"regex", ...]. They are copied as
// they are; src/rules.ts anchors and escapes them when they are compiled.
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const root = process.argv[2];
if (!root) {
  console.error('usage: node scripts/build-list.js <MailTrackerBlocker clone>');
  process.exit(1);
}

const source = fs.readFileSync(path.join(root, 'Source', 'MTBBlockedMessage.m'), 'utf8');
const start = source.search(/\+\s*\(NSDictionary\s*\*?\s*\)\s*getTrackerDict/);
if (start < 0) throw new Error('getTrackerDict not found: has the source changed?');
const text = source.slice(source.indexOf('{', start));

// Tokenizer: string literals, brackets and colons. Comments are skipped.
const vendors = {};
const token = /\/\/[^\n]*|\/\*[\s\S]*?\*\/|@"((?:[^"\\]|\\.)*)"|[[\]:]/g;
let vendor = null;
let last = null;
let depth = 0;
let m;
while ((m = token.exec(text))) {
  if (m[0].startsWith('//') || m[0].startsWith('/*')) continue;
  if (m[1] !== undefined) {
    const value = m[1].replace(/\\(["\\])/g, '$1');
    if (depth > 0) vendors[vendor].push(value);
    else last = value;
  } else if (m[0] === ':' && depth === 0) {
    vendor = last;
    vendors[vendor] = vendors[vendor] || [];
  } else if (m[0] === '[' && vendor) depth++;
  else if (m[0] === ']' && vendor) depth--;
}

// Mailspring's own receipts have a setting of their own (src/detector.ts). The other rule filed
// under its name belongs to GoDaddy's mail service.
if (vendors.Mailspring) {
  vendors.GoDaddy = (vendors.GoDaddy || []).concat(
    vendors.Mailspring.filter((rule) => rule.includes('secureserver.net'))
  );
  delete vendors.Mailspring;
}

// Seen in real mail and missing from the list.
const ADDITIONS = { Substack: ['eotrx.substackcdn.com'] };
for (const [name, rules] of Object.entries(ADDITIONS)) {
  const known = vendors[name] || [];
  vendors[name] = known.concat(rules.filter((rule) => !known.includes(rule)));
}

// Names people know the services by.
const DISPLAY_NAMES = { Intuit: 'Mailchimp', Sendinblue: 'Brevo', 'Infusion Software': 'Keap' };
for (const [name, shown] of Object.entries(DISPLAY_NAMES)) {
  if (!vendors[name]) continue;
  vendors[shown] = (vendors[shown] || []).concat(vendors[name]);
  delete vendors[name];
}

const sorted = {};
for (const name of Object.keys(vendors).sort((a, b) => a.localeCompare(b, 'en'))) {
  const rules = vendors[name].filter(Boolean);
  rules.forEach((rule) => new RegExp(rule, 'i'));
  if (rules.length) sorted[name] = rules;
}

const git = (...args) => execFileSync('git', ['-C', root, ...args], { encoding: 'utf8' }).trim();
const out = {
  source: 'https://github.com/apparition47/MailTrackerBlocker',
  commit: git('rev-parse', 'HEAD'),
  date: git('log', '-1', '--format=%cs'),
  license: 'BSD-3-Clause, see LICENSE-MailTrackerBlocker.txt',
  vendors: sorted,
};
const target = path.join(__dirname, '..', 'data', 'trackers.json');
fs.writeFileSync(target, `${JSON.stringify(out, null, 2)}\n`);
const count = Object.values(sorted).reduce((n, r) => n + r.length, 0);
console.log(`${Object.keys(sorted).length} vendors, ${count} rules`);
