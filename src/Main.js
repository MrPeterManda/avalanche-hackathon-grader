/**
 * Entry points: one-time setup, the Hackathon menu and the form triggers.
 * Functions without a trailing underscore are callable from the menu, from
 * triggers or from the Apps Script editor; the rest are internal.
 */

// Without a token GitHub allows 60 requests an hour, which one busy event uses up.
var REQUIRED_SECRETS_ = ['GITHUB_TOKEN'];

/** Creates the team and judges forms, the result tabs and the triggers. Runs once. */
function setup() {
  var props = PropertiesService.getScriptProperties();
  if (props.getProperty('SETUP_DONE'))
    throw new Error('setup() has already run. It does not run twice, to avoid duplicate forms.');
  REQUIRED_SECRETS_.forEach(function (name) {
    if (!props.getProperty(name))
      throw new Error(
        'Add the ' + name + ' script property first (Project Settings, Script Properties). Nothing was changed.'
      );
  });
  assertPrivacyConfigured_();
  // Recorded once: the team form either mentions the AI service or it does not,
  // and briefings may run only if it does (see briefingsAllowed_).
  var aiNotice = briefingsEnabled_();
  if (!aiNotice)
    Logger.log('No ANTHROPIC_API_KEY: briefings are off and the team form does not mention an AI service.');
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  [TAB.auto, TAB.judges, TAB.leaderboard, TAB.fingerprints, TAB.links].forEach(function (name) {
    if (ss.getSheetByName(name)) throw new Error('A tab named "' + name + '" already exists. Nothing was changed.');
  });

  var teamForm = buildTeamForm_();
  var judges = buildJudgeForm_();

  addTab_(ss, TAB.auto, AUTO_HEADERS, TEXT_COLUMNS[TAB.auto]);
  addTab_(ss, TAB.judges, JUDGE_HEADERS, TEXT_COLUMNS[TAB.judges]);
  addTab_(ss, TAB.leaderboard, LEADER_HEADERS, TEXT_COLUMNS[TAB.leaderboard]);
  addTab_(ss, TAB.fingerprints, FINGERPRINT_HEADERS, TEXT_COLUMNS[TAB.fingerprints]).hideSheet();
  addTab_(ss, TAB.links, ['Form', 'Public link', 'Edit link'])
    .getRange(2, 1, 2, 3)
    .setValues([
      ['Team submission form', teamForm.getPublishedUrl(), teamForm.getEditUrl()],
      ['Judges form', judges.form.getPublishedUrl(), judges.form.getEditUrl()],
    ]);

  ScriptApp.newTrigger('onTeamSubmit').forForm(teamForm).onFormSubmit().create();
  ScriptApp.newTrigger('onJudgeSubmit').forForm(judges.form).onFormSubmit().create();

  props.setProperties({
    AI_NOTICE_SHOWN: aiNotice ? 'yes' : 'no',
    SETUP_DONE: new Date().toISOString(),
    SHEET_ID: ss.getId(),
    TEAM_FORM_ID: teamForm.getId(),
    JUDGE_FORM_ID: judges.form.getId(),
    JUDGE_TEAM_ITEM_ID: String(judges.teamItemId),
  });
}

function onOpen() {
  var close = Utilities.formatDate(new Date(EVENT.cutoffIso), 'Africa/Johannesburg', 'HH:mm');
  SpreadsheetApp.getUi()
    .createMenu('Hackathon')
    .addItem('Refresh judge team list', 'refreshJudgeTeamList')
    .addItem('Build leaderboard', 'buildLeaderboard')
    .addSeparator()
    .addItem('Re-check every team (latest submission)', 'recheckAllTeams')
    .addItem('Rebuild judge scores from the form responses', 'rebuildJudgeScores')
    .addItem('Write missing AI briefings', 'writeMissingBriefings')
    .addSeparator()
    .addItem('Prepare the finish (payout and sign-up forms, close at ' + close + ')', 'prepareFinish')
    .addItem('Close submissions and finalise now', 'closeNow')
    .addToUi();
}

function onTeamSubmit(e) {
  var when = e.response.getTimestamp();
  if (isLate_(when, EVENT.cutoffIso)) {
    Logger.log('Ignored a submission sent after the cut-off.');
    return;
  }
  var result = processTeam_(responseAnswers_(e.response), when);
  // The scores are saved; what follows cannot change them.
  try {
    refreshJudgeTeamList();
  } catch (err) {
    Logger.log('Judge list not refreshed: ' + err.message);
  }
  try {
    if (result.hasRepo) writeBriefing_(result, when);
  } catch (err) {
    Logger.log('Briefing not written: ' + err.message);
  }
}

function onJudgeSubmit(e) {
  var row = judgeRow_(responseAnswers_(e.response), e.response.getTimestamp());
  if (isTestJudge_(row[JUDGE_COL.judge])) return;
  withScriptLock_(function () {
    openSheet_().getSheetByName(TAB.judges).appendRow(row);
  });
}

function judgeRow_(answers, when) {
  var s = [J.demo, J.useful, J.technical, J.potential].map(function (q) {
    return Number(answers[q]) || 0;
  });
  return [
    when,
    safeCell_(answers[J.judge]),
    safeCell_(answers[J.team]),
    s[0],
    s[1],
    s[2],
    s[3],
    s[0] + s[1] + s[2] + s[3],
    safeCell_(answers[J.comments]),
  ];
}

function refreshJudgeTeamList() {
  var props = PropertiesService.getScriptProperties();
  var item = FormApp.openById(props.getProperty('JUDGE_FORM_ID'))
    .getItemById(Number(props.getProperty('JUDGE_TEAM_ITEM_ID')))
    .asListItem();
  var teams = latestAutoRows_(openSheet_())
    .map(function (row) {
      return String(row[AUTO_COL.team]).trim();
    })
    .sort(function (a, b) {
      return a.toLowerCase() < b.toLowerCase() ? -1 : 1;
    });
  item.setChoiceValues(teams.length ? teams : [NO_TEAMS]);
}

function buildLeaderboard() {
  var ss = openSheet_();
  var rows = leaderboardRows_(
    readRows_(ss.getSheetByName(TAB.auto), AUTO_HEADERS.length),
    readRows_(ss.getSheetByName(TAB.judges), JUDGE_HEADERS.length)
  );
  withScriptLock_(function () {
    replaceRows_(ss.getSheetByName(TAB.leaderboard), LEADER_HEADERS.length, rows);
  });
}

/** Menu item: re-checks the latest on-time submission of every team. */
function recheckAllTeams() {
  var outcome = recheckTeams_(null);
  var said = [];
  if (outcome.notReached.length) {
    said.push(outcome.notReached.length + ' teams were not re-checked in time; run it again to continue.');
  }
  if (outcome.kept.length) {
    said.push('The check failed for ' + outcome.kept.join(', ') + ', so their earlier rows stand.');
  }
  if (said.length) tell_(said.join(' '));
}

/**
 * Re-checks the latest on-time submission of each team, or only of the teams
 * whose keys are listed, and appends fresh rows. Nothing is cleared, so a run
 * that stops early loses nothing. A team whose check fails on the network
 * keeps its earlier row. Returns the keys of the teams not reached (out of
 * time, or an error) and the names of the teams whose earlier row was kept.
 */
function recheckTeams_(onlyKeys) {
  var started = Date.now();
  var outcome = { notReached: [], kept: [] };
  latestTeamResponses_().forEach(function (entry) {
    var key = teamKey_(entry.answers[Q.team]);
    if (onlyKeys && onlyKeys.indexOf(key) === -1) return;
    if (Date.now() - started > TIME_BUDGET_MS) {
      outcome.notReached.push(key);
      return;
    }
    try {
      if (!processTeam_(entry.answers, entry.when, true).recorded)
        outcome.kept.push(String(entry.answers[Q.team]).trim());
    } catch (err) {
      Logger.log('Re-check of one team failed and will be retried: ' + err.message);
      outcome.notReached.push(key);
    }
  });
  try {
    refreshJudgeTeamList();
  } catch (err) {
    Logger.log('Judge list not refreshed: ' + err.message);
  }
  return outcome;
}

function rebuildJudgeScores() {
  var formId = PropertiesService.getScriptProperties().getProperty('JUDGE_FORM_ID');
  var rows = FormApp.openById(formId)
    .getResponses()
    .map(function (r) {
      return judgeRow_(responseAnswers_(r), r.getTimestamp());
    })
    .filter(function (row) {
      return !isTestJudge_(row[JUDGE_COL.judge]);
    });
  withScriptLock_(function () {
    replaceRows_(openSheet_().getSheetByName(TAB.judges), JUDGE_HEADERS.length, rows);
  });
}

/** Writes a briefing for every team whose repository has none, or whose last attempt failed for a reason that may pass. */
function writeMissingBriefings() {
  if (!briefingsAllowed_()) {
    tell_(
      'No briefings were written: they need an ANTHROPIC_API_KEY script property, and a team form whose privacy ' +
        'notice says code goes to an AI service (add the key before running setup()).'
    );
    return;
  }
  var started = Date.now();
  var sheet = withScriptLock_(function () {
    return ensureTab_(openSheet_(), TAB.briefing, BRIEFING_HEADERS);
  });
  var done = {};
  readRows_(sheet, BRIEFING_HEADERS.length).forEach(function (row) {
    done[teamKey_(row[1]) + '|' + teamKey_(row[3])] = !isRetryableBriefing_(row[4]);
  });
  var left = 0;
  latestTeamResponses_().forEach(function (entry) {
    var a = entry.answers;
    var repo = parseRepo_(a[Q.repo]);
    if (!repo) return; // Nothing to brief on until the team submits a repository.
    var label = repo.owner + '/' + repo.repo;
    if (done[teamKey_(a[Q.team]) + '|' + teamKey_(label)]) return;
    if (Date.now() - started > TIME_BUDGET_MS) {
      left++;
      return;
    }
    var team = { team: String(a[Q.team]).trim(), track: a[Q.track], repoLabel: label, why: a[Q.why], source: '' };
    try {
      team.source = scanRepo_(repo).source;
    } catch (err) {
      team.readError = err.message;
    }
    writeBriefing_(team, entry.when);
  });
  if (left) tell_('Stopped before the time limit. ' + left + ' teams have no briefing yet. Run it again to continue.');
}

/**
 * Before the cut-off: creates the payout and sign-up forms (once) and schedules
 * the close, the re-check and the leaderboard for the cut-off time.
 */
function prepareFinish() {
  var props = PropertiesService.getScriptProperties();
  var said = [];
  if (props.getProperty('FOLLOW_UP_DONE')) said.push('The payout and Builder Hub forms already existed.');
  else {
    createFollowUpForms_();
    said.push('The prize payout and Builder Hub forms are created; their links are on the Links tab.');
  }
  if (props.getProperty('CLOSED')) said.push('Submissions were already closed.');
  else if (props.getProperty('CUTOFF_SCHEDULED')) said.push('The close was already scheduled.');
  else {
    var at = new Date(EVENT.cutoffIso);
    var soon = at.getTime() <= Date.now() + 90000;
    var trigger = ScriptApp.newTrigger('closeAndFinalise').timeBased();
    if (soon) trigger.after(60000).create();
    else trigger.at(at).create();
    props.setProperty('CUTOFF_SCHEDULED', new Date().toISOString());
    said.push(
      soon
        ? 'The cut-off has passed, so the close runs in about a minute.'
        : 'At the cut-off the team form closes, every team is re-checked and the leaderboard is built, without anyone clicking.'
    );
  }
  tell_(said.join(' '));
}

/** The scheduled entry point. If the cut-off was moved later, an early trigger books the new time instead of closing. */
function closeAndFinalise() {
  if (Date.now() >= new Date(EVENT.cutoffIso).getTime() - 60000) {
    // Only when closing: an early trigger must not delete the close it booked.
    removeTriggers_('closeAndFinalise');
    closeNow();
    return;
  }
  var props = PropertiesService.getScriptProperties();
  withScriptLock_(function () {
    if (props.getProperty('CUTOFF_BOOKED_FOR') === EVENT.cutoffIso) return;
    ScriptApp.newTrigger('closeAndFinalise').timeBased().at(new Date(EVENT.cutoffIso)).create();
    props.setProperty('CUTOFF_BOOKED_FOR', EVENT.cutoffIso);
  });
}

/**
 * Closes the team form and starts the final re-check of every team; the
 * leaderboard is built when the re-check is complete. Safe to run again.
 */
function closeNow() {
  removeTriggers_('closeAndFinalise');
  var props = PropertiesService.getScriptProperties();
  var form = FormApp.openById(props.getProperty('TEAM_FORM_ID'));
  form.setAcceptingResponses(false);
  try {
    form.setCustomClosedFormMessage('Submissions are closed. Thank you; the judges are now looking at your project.');
  } catch (err) {
    // The wording is a courtesy and must never stop the re-check.
  }
  props.setProperty('CLOSED', new Date().toISOString());
  var keys = latestTeamResponses_().map(function (entry) {
    return teamKey_(entry.answers[Q.team]);
  });
  props.setProperties({ RECHECK_PENDING: JSON.stringify(keys), RECHECK_ROUNDS: '0' });
  continueFinalise();
}

var MAX_RECHECK_ROUNDS_ = 5;

/**
 * One round of the final re-check. The next round is booked before any work
 * starts, so an error or Apps Script's six-minute limit cannot strand the
 * close; the pending list is updated only after the round. When nothing is
 * pending, or after MAX_RECHECK_ROUNDS_ rounds, the leaderboard is built.
 */
function continueFinalise() {
  var props = PropertiesService.getScriptProperties();
  var pending = JSON.parse(props.getProperty('RECHECK_PENDING') || '[]');
  var round = Number(props.getProperty('RECHECK_ROUNDS') || 0) + 1;
  removeTriggers_('continueFinalise');
  if (pending.length && round <= MAX_RECHECK_ROUNDS_) {
    ScriptApp.newTrigger('continueFinalise')
      .timeBased()
      .after(7 * 60000)
      .create();
    props.setProperty('RECHECK_ROUNDS', String(round));
    var outcome = recheckTeams_(pending);
    if (outcome.kept.length) Logger.log('Earlier rows kept after a failed check: ' + outcome.kept.length + ' teams.');
    pending = outcome.notReached;
    props.setProperty('RECHECK_PENDING', JSON.stringify(pending));
    if (pending.length) return; // The booked round continues.
  }
  if (pending.length)
    Logger.log(
      pending.length + ' teams still not re-checked after ' + MAX_RECHECK_ROUNDS_ + ' rounds; their earlier rows stand.'
    );
  removeTriggers_('continueFinalise');
  buildLeaderboard();
  props.deleteProperty('RECHECK_PENDING');
  props.setProperty('FINALISED', new Date().toISOString());
}

/** One-off triggers stay listed after they fire; remove them so they do not pile up against the quota. */
function removeTriggers_(handler) {
  ScriptApp.getProjectTriggers().forEach(function (trigger) {
    if (trigger.getHandlerFunction() === handler) ScriptApp.deleteTrigger(trigger);
  });
}

/** Stops before any form is built while the privacy notice would name no one. */
function assertPrivacyConfigured_() {
  if (!isPrivacyConfigured_(EVENT)) {
    throw new Error(
      'Set EVENT.organisers and EVENT.privacyContact in Config.js first: every form names them in its privacy notice.'
    );
  }
}

/** Creates the payout and Builder Hub forms with their answers in tabs of this spreadsheet. Runs once. */
function createFollowUpForms_() {
  assertPrivacyConfigured_();
  var props = PropertiesService.getScriptProperties();
  var ss = openSheet_();
  if (ss.getSheetByName(TAB.payout) || ss.getSheetByName(TAB.builderHub)) {
    throw new Error(
      'A tab named "' + TAB.payout + '" or "' + TAB.builderHub + '" already exists. Nothing was changed.'
    );
  }
  var payout = buildPayoutForm_();
  var hub = buildBuilderHubForm_();
  payout.setDestination(FormApp.DestinationType.SPREADSHEET, ss.getId());
  hub.setDestination(FormApp.DestinationType.SPREADSHEET, ss.getId());
  SpreadsheetApp.flush();

  // Google names the new response tabs itself; rename them by the form each one belongs to.
  SpreadsheetApp.openById(ss.getId())
    .getSheets()
    .forEach(function (sheet) {
      var url;
      try {
        url = sheet.getFormUrl() || '';
      } catch (err) {
        return;
      }
      if (url.indexOf(payout.getId()) !== -1) sheet.setName(TAB.payout);
      else if (url.indexOf(hub.getId()) !== -1) sheet.setName(TAB.builderHub);
    });

  var links = ss.getSheetByName(TAB.links);
  links.appendRow(['Prize payout form (email to winners only)', payout.getPublishedUrl(), payout.getEditUrl()]);
  links.appendRow(['Builder Hub sign-up form (share with every participant)', hub.getPublishedUrl(), hub.getEditUrl()]);
  props.setProperties({
    FOLLOW_UP_DONE: new Date().toISOString(),
    PAYOUT_FORM_ID: payout.getId(),
    HUB_FORM_ID: hub.getId(),
  });
}
