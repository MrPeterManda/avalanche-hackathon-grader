# Threat model

**Scope:** the Apps Script project bound to an event's Google Sheet, its four forms, and this repository.
**Method:** assets first, then trust boundaries, then threats grouped by STRIDE (spoofing, tampering, repudiation, information disclosure, denial of service, elevation of privilege). Each threat names its control and where that control is tested.
**Last reviewed:** 1 December 2026. Review it in any pull request that changes secrets, team input handling, the AI briefing or an external call.

## Assets

| Asset                                            | Why it matters                                                                                                                |
| ------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------- |
| Fair scores                                      | Prize money follows the leaderboard; teams trust that every team was checked the same way                                     |
| The GitHub token                                 | Lifts the rate limit; a leaked token could be abused under the operator's account                                             |
| The Anthropic API key                            | Anyone holding it can spend the operator's credit                                                                             |
| Participants' names, emails and wallet addresses | Personal information under POPIA (the Protection of Personal Information Act); wallet addresses decide where prize money goes |
| The sheet and its scripts                        | Whoever can edit them can change any score                                                                                    |

## Trust boundaries

```mermaid
flowchart LR
  P[Participants' browsers] -->|Google Forms| S[Apps Script in the operator's account]
  S -->|fixed host, read only| F[Fuji RPC]
  S -->|fixed host, read only, token| G[GitHub API]
  S -->|fixed host, key| A[Anthropic API]
  S -->|locked writes| D[(Google Sheet)]
  O[Operator and judges] --> D
```

Everything a participant types, and everything read from their repository, is untrusted. Responses from Fuji, GitHub and the AI model are also treated as untrusted input.

## Threats and controls

| #   | Threat (STRIDE)                                                                                     | Control                                                                                                                                                                      | Tested by                                                                |
| --- | --------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| T1  | **Spoofing:** a team claims another team's deployed contract                                        | A contract address already submitted by another team is flagged for the judges                                                                                               | Judged on the leaderboard flags                                          |
| T2  | **Spoofing:** transactions sent to some other contract are counted                                  | Each receipt must have succeeded and be addressed to the team's own contract                                                                                                 | `checkTransactions_` in `src/Fuji.js`                                    |
| T3  | **Tampering:** a team copies another team's code, renamed                                           | Token sketches ignore names, comments and strings; similarity lowers originality and above 50% is flagged                                                                    | `test/similarity.test.js`                                                |
| T4  | **Tampering:** a submission after the cut-off                                                       | Responses stamped after the cut-off are ignored by the trigger and by every re-check, and repositories are read at their last commit before the cut-off                      | `test/validate.test.js`                                                  |
| T5  | **Tampering:** formula injection (a team name such as `=IMPORTXML(...)`) sends sheet data elsewhere | Every value the script writes from a form, including values copied from one tab to another, goes through `safeCell_`, which makes leading `= + - @` plain text               | `test/validate.test.js`, `test/scoring.test.js`                          |
| T6  | **Tampering:** prompt injection in team code asks the AI briefing for praise or marks               | Team text is wrapped in tags it cannot close, the system prompt says never to follow it, and the briefing cannot change a score                                              | `test/briefing.test.js`; [ADR 0004](adr/0004-ai-advises-never-scores.md) |
| T7  | **Tampering:** server-side request forgery through a crafted repository link                        | Only github.com links are accepted; owner and name must meet GitHub's rules; requests go to the fixed `api.github.com` host; object ids must be hexadecimal                  | `test/validate.test.js`                                                  |
| T8  | **Tampering:** a poisoned dependency or GitHub Action                                               | Development tools pinned exactly with a lockfile; nothing from npm runs in Apps Script; actions pinned by commit; Dependabot and `npm audit`                                 | `.github/workflows/security.yml`                                         |
| T9  | **Repudiation:** a team disputes its score                                                          | Every check is appended with its time, scores, flags and notes; re-checks append rather than overwrite                                                                       | The Auto tab                                                             |
| T10 | **Information disclosure:** a secret committed to the repository                                    | Secrets only in Script Properties; Gitleaks scans the full history on every pull request and before each commit                                                              | `security.yml`, `.pre-commit-config.yaml`                                |
| T11 | **Information disclosure:** a token echoed in an error                                              | GitHub and AI errors are reported as fixed text and status codes, never response bodies                                                                                      | Code review of `src/GitHub.js`, `src/Briefing.js`                        |
| T12 | **Information disclosure:** participants' personal data exposed                                     | Forms collect email only where a question asks for it; the log holds no names, emails or addresses of people; the runbook keeps the sheet private and shares results by copy | `SECURITY.md`; operator procedure in `docs/RUNBOOK.md`                   |
| T13 | **Denial of service:** a huge repository or many submissions stall the checks                       | Caps on files, bytes, transactions and commits read; a time budget on every bulk job; locked writes so parallel triggers never corrupt rows                                  | `src/Config.js` limits                                                   |
| T14 | **Denial of service and cost:** the AI key is spent on oversized input                              | Source capped per team, low effort, a fixed output ceiling, and the key is optional                                                                                          | `test/briefing.test.js`                                                  |
| T15 | **Elevation of privilege:** the script asks for more access than it needs                           | The manifest lists five OAuth scopes: sheets, forms, external requests, triggers and the menu                                                                                | `src/appsscript.json`                                                    |
| T16 | **Tampering:** a passing outage during the final re-check replaces a team's good row with zeros     | A re-check that fails on the network keeps the earlier row; the final re-check runs in rounds that survive an error                                                          | `processTeam_` in `src/Checks.js`; `continueFinalise` in `src/Main.js`   |

## Accepted risks

- **The forms need no sign-in.** Anyone with the judges link can add a score under any judge name, and anyone with the team link can submit under another team's name. The judges link goes only to judges, every score and submission is recorded with its time, and a change of repository or contract is flagged; for a higher-stakes event, turn on sign-in for the judges form.
- **Commit dates are set by whoever makes the commit.** Reading the last commit before the cut-off stops honest late pushes, not a deliberately backdated one; the earlier-work flag and the judges are the check.

- **Whoever can edit the sheet can change any score.** Google's sharing settings are the access control; the operator keeps the sheet private and shares the leaderboard by copying it.
- **The why-blockchain score is by length.** It rewards effort, not insight; the judges score substance.
- **Similarity is an estimate.** A bottom-k sketch can misjudge very short contracts; flags are for judges to look at, never automatic penalties beyond originality.
- **The payout and Builder Hub tabs are written by Google Forms, not the script.** The script never reads them, so a formula typed there cannot reach a tab the script writes; the operator reads those tabs only to pay prizes and count sign-ups.
- **The README and tests checks count presence, not quality.** A README over 200 bytes and one test file earn their points; the judges score quality.
- **Public RPC and GitHub outages.** A failed check is labelled as a failure to re-check, never as a team's fault.
