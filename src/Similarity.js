/**
 * Code similarity between teams.
 *
 * Solidity source is reduced to a token stream (identifiers become I, numbers
 * become N, keywords and symbols stay), cut into overlapping k-grams, hashed,
 * and summarised as a bottom-k sketch (the smallest SIMILARITY.sketchSize
 * hashes). Two sketches estimate the Jaccard similarity of the full k-gram
 * sets. Renaming variables or adding comments does not change the result;
 * different logic does. See docs/adr/0003-token-sketch-similarity.md.
 */

var SOLIDITY_KEYWORDS_ = toSet_(
  (
    'contract interface library function modifier event struct enum mapping ' +
    'constructor returns return if else for while do break continue emit require revert ' +
    'assert public private internal external view pure payable memory storage calldata ' +
    'address uint uint8 uint256 int int256 bool string bytes bytes32 msg sender value ' +
    'block timestamp this new delete true false is using virtual override immutable ' +
    'constant indexed error try catch unchecked transfer call'
  ).split(' ')
);

// The contract every team receives in the starter project. Code that matches
// it is left out of the comparison, so keeping the starter does not look like
// copying another team.
var STARTER_SOURCE = [
  '// SPDX-License-Identifier: MIT',
  'pragma solidity ^0.8.24;',
  'contract Starter {',
  '    address public owner;',
  '    string public message;',
  '    uint256 public updateCount;',
  '    event MessageUpdated(address indexed updatedBy, string newMessage);',
  '    constructor(string memory firstMessage) {',
  '        owner = msg.sender;',
  '        message = firstMessage;',
  '    }',
  '    modifier onlyOwner() {',
  '        require(msg.sender == owner, "Only the owner can do this");',
  '        _;',
  '    }',
  '    function setMessage(string calldata newMessage) external onlyOwner {',
  '        message = newMessage;',
  '        updateCount += 1;',
  '        emit MessageUpdated(msg.sender, newMessage);',
  '    }',
  '}',
].join('\n');

function toSet_(list) {
  var set = {};
  list.forEach(function (item) {
    set[item] = true;
  });
  return set;
}

/**
 * Source without comments, string contents, pragmas or imports. Comments and
 * strings are matched in one pass, so "//" inside a string and a quote inside
 * a comment are each read for what they are.
 */
function cleanSource_(src) {
  return String(src || '')
    .replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*|"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'/g, function (match) {
      return match.charAt(0) === '/' ? ' ' : ' S ';
    })
    .replace(/^\s*(pragma|import)\b[^;]*;/gm, ' ');
}

function tokenise_(src) {
  var raw = cleanSource_(src).match(/[A-Za-z_$][\w$]*|\d[\w.]*|[^\s\w]/g) || [];
  return raw.map(function (t) {
    if (/^\d/.test(t)) return 'N';
    if (/^[A-Za-z_$]/.test(t)) return Object.prototype.hasOwnProperty.call(SOLIDITY_KEYWORDS_, t) ? t : 'I';
    return t;
  });
}

/** 32-bit FNV-1a. Not for security: only to bucket k-grams. */
function fnv1a32_(s) {
  var h = 0x811c9dc5;
  for (var i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h >>> 0;
}

/** Distinct k-gram hashes of the source, in order of first appearance. */
function kgramHashes_(src) {
  var tokens = tokenise_(src);
  var k = SIMILARITY.kgram;
  var seen = {};
  var out = [];
  for (var i = 0; i + k <= tokens.length; i++) {
    var h = fnv1a32_(tokens.slice(i, i + k).join(' '));
    if (!seen[h]) {
      seen[h] = true;
      out.push(h);
    }
  }
  return out;
}

var starterHashes_ = null;
function starterHashSet_() {
  if (!starterHashes_) starterHashes_ = toSet_(kgramHashes_(STARTER_SOURCE));
  return starterHashes_;
}

function normaliseLine_(line) {
  return line.replace(/\s+/g, ' ').trim();
}

var starterLines_ = null;

/** The source, cleaned, with every line that also occurs in the starter contract removed. */
function withoutStarterLines_(src) {
  if (!starterLines_) {
    starterLines_ = toSet_(cleanSource_(STARTER_SOURCE).split('\n').map(normaliseLine_));
  }
  return cleanSource_(src)
    .split('\n')
    .filter(function (line) {
      return !starterLines_[normaliseLine_(line)];
    })
    .join('\n');
}

/** Bottom-k sketch: sorted, distinct, starter k-grams removed, at most sketchSize long. */
function makeSketch_(src) {
  var starter = starterHashSet_();
  return kgramHashes_(src)
    .filter(function (h) {
      return !starter[h];
    })
    .sort(function (a, b) {
      return a - b;
    })
    .slice(0, SIMILARITY.sketchSize);
}

/** Estimated Jaccard similarity of two sketches, from 0 to 1. */
function sketchSimilarity_(a, b) {
  if (!a || !b || !a.length || !b.length) return 0;
  var inA = toSet_(a);
  var inB = toSet_(b);
  var union = Object.keys(toSet_(a.concat(b)))
    .map(Number)
    .sort(function (x, y) {
      return x - y;
    });
  var k = Math.min(SIMILARITY.sketchSize, union.length);
  var both = 0;
  for (var i = 0; i < k; i++) if (inA[union[i]] && inB[union[i]]) both++;
  return both / k;
}

/** The percentage of a team's contract code that is its own rather than the starter's. */
function ownCodeShare_(src) {
  var starter = starterHashSet_();
  var all = kgramHashes_(src);
  if (!all.length) return 0;
  var own = all.filter(function (h) {
    return !starter[h];
  }).length;
  return Math.round((own / all.length) * 100);
}
