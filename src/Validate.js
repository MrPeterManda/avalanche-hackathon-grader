/**
 * Input guards. Everything a team types is untrusted: these functions are the
 * only way form text reaches a URL, a spreadsheet cell or a prompt.
 */

// GitHub's own rules: an owner is 1 to 39 letters, digits or single hyphens,
// not starting with a hyphen; a repository name is 1 to 100 letters, digits,
// dots, hyphens or underscores, and is never "." or "..".
var OWNER_PATTERN_ = /^[A-Za-z0-9](?:[A-Za-z0-9]|-(?=[A-Za-z0-9])){0,38}$/;
var REPO_PATTERN_ = /^[A-Za-z0-9._-]{1,100}$/;

/**
 * Reads a GitHub repository from a link a team typed.
 * Returns { owner, repo } or null. Only github.com is accepted, so the
 * requests that follow can never be pointed at another host.
 */
function parseRepo_(text) {
  var m = /(?:^|\s)(?:(?:https?:\/\/)?(?:www\.)?github\.com\/|git@github\.com:)([^/\s?#]+)\/([^/\s?#]+)/i.exec(
    String(text || '')
  );
  if (!m) return null;
  var owner = m[1];
  var repo = m[2].replace(/\.git$/i, '');
  if (!OWNER_PATTERN_.test(owner)) return null;
  if (!REPO_PATTERN_.test(repo) || repo === '.' || repo === '..') return null;
  return { owner: owner, repo: repo };
}

/** Distinct transaction hashes found anywhere in the text, lower case, in order. */
function parseTxHashes_(text) {
  var found = String(text || '').match(/0x[a-fA-F0-9]{64}(?![a-fA-F0-9])/g) || [];
  var seen = {};
  return found
    .map(function (h) {
      return h.toLowerCase();
    })
    .filter(function (h) {
      if (seen[h]) return false;
      seen[h] = true;
      return true;
    });
}

/** A contract address in lower case, or '' when the text is not exactly one address. */
function normaliseAddress_(text) {
  var s = String(text || '')
    .trim()
    .toLowerCase();
  return /^0x[0-9a-f]{40}$/.test(s) ? s : '';
}

/** A git object id (SHA-1 or SHA-256), as returned in a tree listing. */
function isGitObjectId_(s) {
  return /^[0-9a-f]{40}([0-9a-f]{24})?$/.test(String(s || ''));
}

/**
 * Makes form text safe to write to a cell: text starting with = + - or @ would
 * otherwise be run by Sheets as a formula.
 */
function safeCell_(value) {
  var s = String(value == null ? '' : value).trim();
  return /^[=+\-@]/.test(s) ? "'" + s : s;
}

/** True when a submission time is after the cut-off. An unreadable time is not late. */
function isLate_(when, cutoffIso) {
  var t = toMillis_(when);
  return t > 0 && t > new Date(cutoffIso).getTime();
}

/** A Date, a date string or a number of milliseconds as milliseconds; 0 when unreadable. */
function toMillis_(value) {
  var t = value instanceof Date ? value.getTime() : new Date(value).getTime();
  return isNaN(t) ? 0 : t;
}

/** Team names are matched without regard to case or surrounding spaces. */
function teamKey_(name) {
  return String(name || '')
    .trim()
    .toLowerCase();
}
