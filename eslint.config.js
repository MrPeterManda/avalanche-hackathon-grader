'use strict';

const fs = require('node:fs');
const path = require('node:path');
const js = require('@eslint/js');
const globals = require('globals');

// Apps Script loads every file in src/ into one global scope. Read the
// top-level names each file declares, so a reference to another file's
// function is allowed and a misspelt one still fails as undefined.
const srcDir = path.join(__dirname, 'src');
const projectGlobals = {};
for (const file of fs.readdirSync(srcDir).filter((f) => f.endsWith('.js'))) {
  const text = fs.readFileSync(path.join(srcDir, file), 'utf8');
  for (const match of text.matchAll(/^(function|var)\s+([A-Za-z_$][\w$]*)/gm)) {
    // A cache held in a top-level var is assigned later; functions never are.
    projectGlobals[match[2]] = match[1] === 'var' ? 'writable' : 'readonly';
  }
}

const appsScriptServices = {
  FormApp: 'readonly',
  LockService: 'readonly',
  Logger: 'readonly',
  PropertiesService: 'readonly',
  ScriptApp: 'readonly',
  SpreadsheetApp: 'readonly',
  UrlFetchApp: 'readonly',
  Utilities: 'readonly',
};

module.exports = [
  { ignores: ['node_modules/'] },
  js.configs.recommended,
  {
    files: ['src/**/*.js'],
    languageOptions: {
      ecmaVersion: 2020,
      sourceType: 'script',
      globals: { ...appsScriptServices, ...projectGlobals },
    },
    rules: {
      // Top-level functions are called by triggers, the menu or other files.
      'no-unused-vars': ['error', { vars: 'local', args: 'after-used', caughtErrors: 'none' }],
      'no-redeclare': ['error', { builtinGlobals: false }],
      eqeqeq: ['error', 'always', { null: 'ignore' }],
      'no-var': 'off',
    },
  },
  {
    files: ['test/**/*.js', 'eslint.config.js'],
    languageOptions: { ecmaVersion: 2022, sourceType: 'commonjs', globals: globals.node },
  },
];
