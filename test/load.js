'use strict';

const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

/**
 * Loads every file in src/ into one context, the way Apps Script does, and
 * returns that context. Google services are absent, so only pure functions
 * can be called; a test that reaches a service fails loudly.
 */
function loadSource() {
  const context = vm.createContext({});
  const dir = path.join(__dirname, '..', 'src');
  for (const file of fs
    .readdirSync(dir)
    .filter((f) => f.endsWith('.js'))
    .sort()) {
    vm.runInContext(fs.readFileSync(path.join(dir, file), 'utf8'), context, { filename: file });
  }
  return context;
}

module.exports = { loadSource };
