/**
 * The automatic checks for one team submission.
 *
 * checkTeam_ does the network work (Fuji and GitHub) without holding the lock;
 * finishTeam_ compares the team with the others already in the sheet and must
 * run with the lock held.
 */

function checkTeam_(answers) {
  var flags = [];
  var notes = [];
  var team = String(answers[Q.team] || '').trim();
  var typedContract = String(answers[Q.contract] || '').trim();
  var contract = normaliseAddress_(typedContract);

  var deployment = 0;
  if (!typedContract) flags.push('No contract submitted yet');
  else if (!contract) flags.push('Contract address not recognised');
  else {
    try {
      if (hasContractCode_(contract)) deployment = 10;
      else flags.push('No contract at this address on Fuji');
    } catch (err) {
      flags.push('Fuji check failed; re-check this team');
      notes.push('Deployment check error: ' + err.message);
    }
  }

  var transactions = 0;
  if (contract) {
    var hashes = parseTxHashes_(answers[Q.txs]);
    var tx = checkTransactions_(hashes, contract);
    transactions = transactionScore_(tx.successful);
    notes = notes.concat(tx.notes);
    var checked = Math.min(hashes.length, FUJI.maxTransactionsChecked);
    notes.push(tx.successful + ' of ' + checked + ' transactions checked succeeded on the contract');
    if (tx.successful < 2) flags.push('Fewer than two valid transactions');
  }

  var repoScores = checkRepository_(answers[Q.repo], flags, notes);
  return {
    team: team,
    track: answers[Q.track],
    members: answers[Q.members],
    why: answers[Q.why],
    demo: answers[Q.demo],
    contract: contract,
    repoLabel: repoScores.label,
    hasRepo: repoScores.hasRepo,
    // A failed network check says nothing about the team's work.
    checkFailed: Boolean(repoScores.readError) || flags.indexOf('Fuji check failed; re-check this team') !== -1,
    readError: repoScores.readError,
    source: repoScores.source,
    sketch: repoScores.sketch,
    flags: flags,
    notes: notes,
    scores: {
      deployment: deployment,
      transactions: transactions,
      why: whyScore_(answers[Q.why]),
      readme: repoScores.readme,
      tests: repoScores.tests,
      access: repoScores.access,
    },
  };
}

function checkRepository_(typed, flags, notes) {
  var out = {
    label: String(typed || '').trim(),
    hasRepo: false,
    readError: '',
    source: '',
    sketch: [],
    readme: 0,
    tests: 0,
    access: 0,
  };
  var repo = parseRepo_(typed);
  if (!repo) {
    flags.push(out.label ? 'Repository link not recognised' : 'No repository submitted yet');
    return out;
  }
  out.label = repo.owner + '/' + repo.repo;
  out.hasRepo = true;
  try {
    var info = scanRepo_(repo);
    out.readme = info.readme ? 5 : 0;
    out.tests = info.testFiles > 0 ? 5 : 0;
    out.source = info.source;
    out.sketch = makeSketch_(info.source);
    out.access = accessControlScore_(info.source);
    notes.push(info.sourceFiles + ' Solidity files read, ' + info.testFiles + ' test files found');
    if (info.sourceFiles)
      notes.push(ownCodeShare_(info.source) + "% of the contract code is the team's own, not the starter's");
    var earlier = earlierWork_(info, EVENT.startIso);
    if (earlier.flag) flags.push(earlier.flag);
    if (earlier.note) notes.push(earlier.note);
    if (!info.sourceFiles) flags.push('No Solidity source found');
    else if (!out.sketch.length) flags.push('Only the starter contract was found; no code of the team to compare');
  } catch (err) {
    out.readError = err.message;
    flags.push('Repository could not be read');
    notes.push('Repository error: ' + err.message);
  }
  return out;
}

/**
 * Originality against every other team, and two checks the judges should see:
 * a contract address another team already used, and a resubmission that changed
 * the repository or contract. Sets result.row. Call with the script lock held.
 */
function finishTeam_(result, ss, when) {
  var key = teamKey_(result.team);
  var best = { similarity: 0, team: '' };
  if (result.sketch.length) {
    latestSketches_(readRows_(ss.getSheetByName(TAB.fingerprints), FINGERPRINT_HEADERS.length)).forEach(
      function (entry) {
        if (entry.key === key) return;
        var similarity = sketchSimilarity_(result.sketch, entry.sketch);
        if (similarity > best.similarity) best = { similarity: similarity, team: entry.team };
      }
    );
    if (best.similarity >= SIMILARITY.flagAtOrAbove) {
      result.flags.push('Similar to ' + best.team + ' (' + Math.round(best.similarity * 100) + '%)');
    }
  }
  var originality = result.sketch.length ? originalityScore_(best.similarity) : 0;

  latestAutoRows_(ss).forEach(function (row) {
    var rowContract = String(row[AUTO_COL.contract]).trim().toLowerCase();
    if (teamKey_(row[AUTO_COL.team]) !== key) {
      if (result.contract && rowContract === result.contract) {
        result.flags.push('Same contract address as ' + String(row[AUTO_COL.team]).trim());
      }
      return;
    }
    var rowRepo = String(row[AUTO_COL.repo]).trim().toLowerCase();
    if ((rowRepo && rowRepo !== result.repoLabel.toLowerCase()) || (rowContract && rowContract !== result.contract)) {
      result.flags.push('Resubmission changed the repository or contract; confirm with the team');
    }
  });

  var s = result.scores;
  var total = s.deployment + s.transactions + s.why + s.readme + s.tests + s.access + originality;
  result.row = [
    when,
    safeCell_(result.team),
    safeCell_(result.track),
    safeCell_(result.members),
    safeCell_(result.repoLabel),
    result.contract,
    s.deployment,
    s.transactions,
    s.why,
    s.readme,
    s.tests,
    s.access,
    originality,
    total,
    Math.round(best.similarity * 100) / 100,
    result.flags.join('; '),
    result.notes.join('; '),
    safeCell_(result.why),
    safeCell_(result.demo),
  ];
}

/**
 * Checks one submission and records it. With keepGoodRow, used by re-checks,
 * a check that failed on the network does not replace the team's last row:
 * a passing outage must not cost a team points it has already earned.
 * Returns the check result, with recorded set to false when nothing was written.
 */
function processTeam_(answers, when, keepGoodRow) {
  var result = checkTeam_(answers);
  result.recorded = withScriptLock_(function () {
    var ss = openSheet_();
    var key = teamKey_(result.team);
    if (keepGoodRow && result.checkFailed) {
      var previous = latestAutoRows_(ss).filter(function (row) {
        return teamKey_(row[AUTO_COL.team]) === key;
      });
      if (previous.length) return false;
    }
    finishTeam_(result, ss, when);
    ss.getSheetByName(TAB.auto).appendRow(result.row);
    // Recorded even when empty, so a team's replaced code stops being compared.
    if (result.hasRepo && !result.readError) {
      ss.getSheetByName(TAB.fingerprints).appendRow([
        when,
        safeCell_(result.team),
        safeCell_(result.repoLabel),
        result.sketch.join(' '),
      ]);
    }
    return true;
  });
  return result;
}
