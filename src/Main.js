/**
 * Entry points: one-time setup, the Hackathon menu and the form triggers.
 * Functions without a trailing underscore are callable from the menu, from
 * triggers or from the Apps Script editor; the rest are internal.
 */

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
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  [TAB.auto, TAB.judges, TAB.leaderboard, TAB.fingerprints, TAB.links].forEach(function (name) {
    if (ss.getSheetByName(name)) throw new Error('A tab named "' + name + '" already exists. Nothing was changed.');
  });

  var teamForm = buildTeamForm_();
  var judges = buildJudgeForm_();

  addTab_(ss, TAB.auto, AUTO_HEADERS);
  addTab_(ss, TAB.judges, JUDGE_HEADERS);
  addTab_(ss, TAB.leaderboard, LEADER_HEADERS);
  addTab_(ss, TAB.fingerprints, FINGERPRINT_HEADERS).hideSheet();
  addTab_(ss, TAB.links, ['Form', 'Public link', 'Edit link'])
    .getRange(2, 1, 2, 3)
    .setValues([
      ['Team submission form', teamForm.getPublishedUrl(), teamForm.getEditUrl()],
      ['Judges form', judges.form.getPublishedUrl(), judges.form.getEditUrl()],
    ]);

  ScriptApp.newTrigger('onTeamSubmit').forForm(teamForm).onFormSubmit().create();
  ScriptApp.newTrigger('onJudgeSubmit').forForm(judges.form).onFormSubmit().create();

  props.setProperties({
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
    writeBriefing_(result, when);
  } catch (err) {
    Logger.log('Briefing not written: ' + err.message);
  }
}

function onJudgeSubmit(e) {
  var row = judgeRow_(responseAnswers_(e.response), e.response.getTimestamp());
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

/**
 * Re-checks the latest on-time submission of every team and appends fresh
 * rows. Nothing is cleared, so a run that stops early loses nothing.
 */
function recheckAllTeams() {
  var started = Date.now();
  var notReached = [];
  latestTeamResponses_().forEach(function (entry) {
    if (Date.now() - started > TIME_BUDGET_MS) notReached.push(String(entry.answers[Q.team]).trim());
    else processTeam_(entry.answers, entry.when);
  });
  refreshJudgeTeamList();
  if (notReached.length) {
    tell_(
      'Stopped before the time limit. Not re-checked: ' +
        notReached.join(', ') +
        '. Their earlier rows are unchanged. Run it again to continue.'
    );
  }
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

/** Writes a briefing for every team whose latest submission has none, or whose last attempt failed. */
function writeMissingBriefings() {
  if (!PropertiesService.getScriptProperties().getProperty('ANTHROPIC_API_KEY')) {
    tell_('No ANTHROPIC_API_KEY script property is set, so no briefings were written.');
    return;
  }
  var started = Date.now();
  var sheet = withScriptLock_(function () {
    return ensureTab_(openSheet_(), TAB.briefing, BRIEFING_HEADERS);
  });
  var done = {};
  readRows_(sheet, BRIEFING_HEADERS.length).forEach(function (row) {
    done[teamKey_(row[1]) + '|' + teamKey_(row[3])] = !/^No briefing:/.test(String(row[4]));
  });
  var left = [];
  latestTeamResponses_().forEach(function (entry) {
    var a = entry.answers;
    var repo = parseRepo_(a[Q.repo]);
    var label = repo ? repo.owner + '/' + repo.repo : String(a[Q.repo] || '').trim();
    if (done[teamKey_(a[Q.team]) + '|' + teamKey_(label)]) return;
    if (Date.now() - started > TIME_BUDGET_MS) {
      left.push(String(a[Q.team]).trim());
      return;
    }
    var source = '';
    try {
      if (repo) source = scanRepo_(repo).source;
    } catch (err) {
      // The briefing says no source could be read.
    }
    writeBriefing_(
      { team: String(a[Q.team]).trim(), track: a[Q.track], repoLabel: label, why: a[Q.why], source: source },
      entry.when
    );
  });
  if (left.length)
    tell_('Stopped before the time limit. No briefing yet for: ' + left.join(', ') + '. Run it again to continue.');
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
  if (props.getProperty('FINALISED')) said.push('Submissions were already closed and finalised.');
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

/** Closes the team form, re-checks every team on the same footing and builds the leaderboard. Safe to run again. */
function closeNow() {
  var props = PropertiesService.getScriptProperties();
  var form = FormApp.openById(props.getProperty('TEAM_FORM_ID'));
  form.setAcceptingResponses(false);
  try {
    form.setCustomClosedFormMessage('Submissions are closed. Thank you; the judges are now looking at your project.');
  } catch (err) {
    // The wording is a courtesy and must never stop the re-check.
  }
  props.setProperty('FINALISED', new Date().toISOString());
  recheckAllTeams();
  buildLeaderboard();
}

/** Creates the payout and Builder Hub forms with their answers in tabs of this spreadsheet. Runs once. */
function createFollowUpForms_() {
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
      var url = '';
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
