/**
 * Scoring rules. Pure functions only: no Google services, so every rule here
 * is covered by the offline tests.
 *
 * The automatic half of the score is out of 50:
 *   deployment 10, transactions 10, why-blockchain answer 5,
 *   README 5, tests 5, access control 5, originality 10.
 * Judges score the other 50 (see J in Config.js).
 */

/** Originality from the highest similarity to another team: 10 down to 0. */
function originalityScore_(similarity) {
  var full = SIMILARITY.fullCreditAtOrBelow;
  var zero = SIMILARITY.zeroCreditAtOrAbove;
  if (similarity <= full) return 10;
  if (similarity >= zero) return 0;
  return Math.round(((10 * (zero - similarity)) / (zero - full)) * 10) / 10;
}

/** The written answer earns marks for substance, judged here by length only. */
function whyScore_(text) {
  var words = String(text || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;
  if (words >= 40) return 5;
  if (words >= 15) return 3;
  return 0;
}

/** Two successful transactions sent to the team's own contract earn full marks. */
function transactionScore_(successful) {
  return Math.min(successful, 2) * 5;
}

function isVendorPath_(path) {
  // .deps is where Remix keeps the libraries a workspace imports.
  return (
    /(^|\/)(node_modules|lib|\.deps|dependencies|artifacts|cache|out|typechain[^/]*)\//i.test(path) ||
    // A copied package keeps its npm scope or its name as a folder, wherever it is put.
    /(^|\/)(@[^/]+|openzeppelin[^/]*)\//i.test(path)
  );
}

/**
 * The example files that Hardhat, Foundry and Remix create in a new project.
 * Left in place they are not the team's work, so they are neither compared nor scored.
 */
function isTemplatePath_(path) {
  return (
    /(^|\/)(Lock|Counter|1_Storage|2_Owner|3_Ballot)\.sol$/.test(path) ||
    /(^|\/)(Counter\.t\.sol|Lock\.(js|ts)|\w*Ballot_test\.sol)$/.test(path)
  );
}

/** A test file in a language a hackathon project uses; a placeholder such as .gitkeep is not a test. */
function isTestPath_(path) {
  return (
    /(^|\/)(tests?|__tests__|spec)\/(.*\/)?[^/]+\.(sol|js|ts|mjs|cjs|py)$/i.test(path) ||
    /\.t\.sol$/i.test(path) ||
    /\.(test|spec)\.(js|ts|mjs|cjs)$/i.test(path) ||
    /(^|\/)test_[^/]*\.py$/i.test(path)
  );
}

/** A README counts at the top level or in a subfolder of the team's own code. */
function isReadmePath_(path) {
  return /(^|\/)readme(\.[a-z]+)?$/i.test(path) && !isVendorPath_(path);
}

/** Contract source worth comparing: Solidity outside scripts, mocks and dependencies. */
function isContractPath_(path) {
  return (
    /\.sol$/i.test(path) && !isVendorPath_(path) && !isTestPath_(path) && !/(^|\/)(script|scripts|mocks?)\//i.test(path)
  );
}

/** Some form of access control: a known library, an only-modifier, or a sender check. */
function hasAccessControl_(src) {
  var s = cleanSource_(src);
  return (
    /\bonlyOwner\b|\bonlyRole\b|\bAccessControl\b|\bOwnable\b/.test(s) ||
    /\bmodifier\s+only\w*/.test(s) ||
    /(require|if)\s*\([^;{]*msg\s*\.\s*sender/.test(s)
  );
}

/**
 * Access control earns its points only in code the team wrote. Lines that
 * match the starter contract are taken out first, because the starter already
 * has an owner check; keeping it, even with additions, scores nothing for it.
 */
function accessControlScore_(source) {
  return hasAccessControl_(withoutStarterLines_(source)) ? 5 : 0;
}

/** How many of these commits (GitHub API objects) are dated before the event started. */
function commitCounts_(commits, startIso) {
  var start = new Date(startIso).getTime();
  var counts = { before: 0, total: 0 };
  (commits || []).forEach(function (c) {
    var t = toMillis_(c && c.commit && c.commit.author && c.commit.author.date);
    if (!t) return;
    counts.total++;
    if (t < start) counts.before++;
  });
  return counts;
}

/**
 * Earlier work is allowed, but judges should score what was added on the day.
 * Returns a flag for the judges and a note with the evidence.
 */
function earlierWork_(info, startIso) {
  var start = new Date(startIso).getTime();
  var created = toMillis_(info.created);
  var existed = created > 0 && created < start;
  var notes = [];
  if (existed) notes.push('Repository created ' + String(info.created).slice(0, 10));
  if (info.commitsTotal > 0) {
    notes.push(
      info.commitsBefore +
        ' of ' +
        info.commitsTotal +
        ' commits on the default branch are dated before the event started'
    );
  }
  return {
    flag: existed || info.commitsBefore > 0 ? 'Work started before today; judge what was added today' : '',
    note: notes.join('; '),
  };
}

/**
 * The newest row per team from rows shaped like AUTO_HEADERS, in order of
 * first appearance. On equal times the later row wins, because a re-check is
 * appended below the row it replaces.
 */
function latestPerTeam_(rows) {
  var byKey = {};
  var order = [];
  rows.forEach(function (row) {
    var key = teamKey_(row[AUTO_COL.team]);
    if (!key) return;
    if (!byKey[key]) order.push(key);
    if (!byKey[key] || toMillis_(row[AUTO_COL.when]) >= toMillis_(byKey[key][AUTO_COL.when])) byKey[key] = row;
  });
  return order.map(function (key) {
    return byKey[key];
  });
}

/**
 * The newest sketch per team from Fingerprints rows (time, team, repository,
 * sketch), so code a team has since replaced is never compared.
 */
function latestSketches_(rows) {
  var byKey = {};
  rows.forEach(function (row) {
    var key = teamKey_(row[1]);
    if (!key) return;
    if (!byKey[key] || toMillis_(row[0]) >= toMillis_(byKey[key].when)) {
      byKey[key] = {
        key: key,
        team: String(row[1]).trim(),
        when: row[0],
        sketch: String(row[3]).trim() ? String(row[3]).trim().split(' ').map(Number) : [],
      };
    }
  });
  return Object.keys(byKey).map(function (k) {
    return byKey[k];
  });
}

/** A judge name starting with "test" (any case) was a check of the system; those scores never count. */
function isTestJudge_(name) {
  return /^\s*test(\b|_)/i.test(String(name || ''));
}

/**
 * Leaderboard rows from the latest automatic row per team and every judge row.
 * Each judge's latest score for a team counts once; the judge part is the average.
 */
function leaderboardRows_(autoRows, judgeRows) {
  var perTeam = {};
  judgeRows.forEach(function (row) {
    var team = teamKey_(row[JUDGE_COL.team]);
    var judge = teamKey_(row[JUDGE_COL.judge]);
    if (!team || !judge || isTestJudge_(row[JUDGE_COL.judge])) return;
    perTeam[team] = perTeam[team] || {};
    perTeam[team][judge] = Number(row[JUDGE_COL.total]) || 0;
  });

  var out = latestPerTeam_(autoRows).map(function (row) {
    var scores = perTeam[teamKey_(row[AUTO_COL.team])] || {};
    var judges = Object.keys(scores);
    var sum = judges.reduce(function (acc, j) {
      return acc + scores[j];
    }, 0);
    var average = judges.length ? round1_(sum / judges.length) : 0;
    var automatic = Number(row[AUTO_COL.total]) || 0;
    // Values read back from the sheet lose the protecting apostrophe, so they are made safe again.
    return [
      0,
      safeCell_(row[AUTO_COL.team]),
      safeCell_(row[AUTO_COL.track]),
      automatic,
      average,
      judges.length,
      round1_(automatic + average),
      eligibility_(row),
      safeCell_(row[AUTO_COL.flags]),
    ];
  });
  out.sort(function (a, b) {
    return b[6] - a[6];
  });
  // Equal totals share a rank (1, 2, 2, 4): the order of submission is not a tie-breaker.
  out.forEach(function (row, i) {
    row[0] = i > 0 && row[6] === out[i - 1][6] ? out[i - 1][0] : i + 1;
  });
  return out;
}

/** Only a working deployment on Fuji can win; a failed check is not a failure of the team. */
function eligibility_(autoRow) {
  if (Number(autoRow[AUTO_COL.deployment]) > 0) return 'Yes';
  if (/Fuji check failed/.test(String(autoRow[AUTO_COL.flags]))) return 'Check failed; re-check';
  return 'No; no working Fuji deployment';
}

function round1_(n) {
  return Math.round(n * 10) / 10;
}
