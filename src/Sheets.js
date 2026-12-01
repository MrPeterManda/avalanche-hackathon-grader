/**
 * The spreadsheet: tabs, locked writes and messages to whoever ran a menu item.
 */

function openSheet_() {
  var id = PropertiesService.getScriptProperties().getProperty('SHEET_ID');
  return id ? SpreadsheetApp.openById(id) : SpreadsheetApp.getActiveSpreadsheet();
}

/**
 * Runs fn holding the script lock. Form triggers can fire at the same time, so
 * every write to the sheet goes through here; network calls stay outside it.
 */
function withScriptLock_(fn) {
  var lock = LockService.getScriptLock();
  lock.waitLock(LOCK_WAIT_MS);
  try {
    return fn();
  } finally {
    lock.releaseLock();
  }
}

function addTab_(ss, name, headers) {
  var sheet = ss.insertSheet(name, ss.getNumSheets());
  sheet.getRange(1, 1, 1, headers.length).setValues([headers]).setFontWeight('bold');
  sheet.setFrozenRows(1);
  return sheet;
}

function ensureTab_(ss, name, headers) {
  return ss.getSheetByName(name) || addTab_(ss, name, headers);
}

/** Every row under the header, as many columns as the header has. */
function readRows_(sheet, width) {
  var last = sheet.getLastRow();
  return last > 1 ? sheet.getRange(2, 1, last - 1, width).getValues() : [];
}

function replaceRows_(sheet, width, rows) {
  if (sheet.getLastRow() > 1) sheet.getRange(2, 1, sheet.getLastRow() - 1, width).clearContent();
  if (rows.length) sheet.getRange(2, 1, rows.length, width).setValues(rows);
}

/** A dialog when someone is at the sheet; the log when a trigger is running. */
function tell_(message) {
  try {
    SpreadsheetApp.getUi().alert(message);
  } catch (err) {
    Logger.log(message);
  }
}

function latestAutoRows_(ss) {
  return latestPerTeam_(readRows_(ss.getSheetByName(TAB.auto), AUTO_HEADERS.length));
}
