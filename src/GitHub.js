/**
 * Public GitHub repositories, read only, through the REST API.
 *
 * Only api.github.com is ever called, with an owner and repository name that
 * have passed parseRepo_ and object ids that have passed isGitObjectId_. The
 * token (required by setup) needs read access to public repositories only and
 * is never written anywhere.
 */

function githubGet_(path) {
  var headers = { Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' };
  var token = PropertiesService.getScriptProperties().getProperty('GITHUB_TOKEN');
  if (token) headers.Authorization = 'Bearer ' + token;
  var res = UrlFetchApp.fetch(GITHUB.apiBase + path, { headers: headers, muteHttpExceptions: true });
  var code = res.getResponseCode();
  if (code === 200) return JSON.parse(res.getContentText());
  // Messages are fixed text: a response body is never shown, in case it echoes a header.
  if (code === 404) throw new Error('not found or not public');
  if (code === 409) throw new Error('the repository is empty; nothing has been pushed to it yet');
  if (code === 401) throw new Error('GitHub token rejected');
  if (code === 403 || code === 429) throw new Error('GitHub rate limit or access denied');
  throw new Error('GitHub returned ' + code);
}

function repoPath_(repo) {
  return '/repos/' + encodeURIComponent(repo.owner) + '/' + encodeURIComponent(repo.repo);
}

/**
 * Reads what the automatic checks need from a repository, as it stood at its
 * last commit before the cut-off (or now, during the event): whether it has a
 * README and tests, its contract source (capped in files and bytes, read in
 * path order), and when the work was done. A commit's date is set by whoever
 * makes it, so the pin stops honest late pushes, not a deliberate backdate.
 */
function scanRepo_(repo) {
  var base = repoPath_(repo);
  var meta = githubGet_(base);
  var until = new Date(Math.min(Date.now(), new Date(EVENT.cutoffIso).getTime())).toISOString();
  var commits = githubGet_(
    base +
      '/commits?per_page=' +
      GITHUB.maxCommitsRead +
      '&sha=' +
      encodeURIComponent(String(meta.default_branch || '')) +
      '&until=' +
      encodeURIComponent(until)
  );
  var ref = commits.length ? String(commits[0].sha) : '';
  if (!isGitObjectId_(ref)) throw new Error('no commit before the cut-off');
  var counts = commitCounts_(commits, EVENT.startIso);
  var tree = githubGet_(base + '/git/trees/' + ref + '?recursive=1').tree || [];

  var out = {
    readme: false,
    testFiles: 0,
    sourceFiles: 0,
    source: '',
    created: String(meta.created_at || ''),
    commitsBefore: counts.before,
    commitsTotal: counts.total,
  };
  var contracts = [];
  tree.forEach(function (f) {
    if (f.type !== 'blob') return;
    if (isReadmePath_(f.path) && (f.size || 0) > GITHUB.minReadmeBytes) out.readme = true;
    if (isVendorPath_(f.path) || isTemplatePath_(f.path)) return;
    if (isTestPath_(f.path)) out.testFiles++;
    else if (isContractPath_(f.path) && isGitObjectId_(f.sha)) contracts.push(f);
  });

  contracts.sort(function (a, b) {
    return a.path < b.path ? -1 : 1;
  });
  var bytes = 0;
  for (var i = 0; i < contracts.length && out.sourceFiles < GITHUB.maxSourceFiles; i++) {
    // One oversized file (a flattened contract, say) is skipped, not allowed to end the read.
    if (bytes + (contracts[i].size || 0) > GITHUB.maxSourceBytes) continue;
    var text = readBlob_(base, contracts[i].sha);
    bytes += text.length;
    // A comment line, so the file marker does not change the similarity sketch.
    out.source += '\n// FILE: ' + contracts[i].path.replace(/[\r\n]/g, ' ') + '\n' + text;
    out.sourceFiles++;
  }
  return out;
}

function readBlob_(base, sha) {
  var blob = githubGet_(base + '/git/blobs/' + sha);
  return Utilities.newBlob(Utilities.base64Decode(String(blob.content || '').replace(/\s/g, ''))).getDataAsString();
}
