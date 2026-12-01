# Work Breakdown Structure: Avalanche hackathon grader

**Repository:** https://github.com/MrPeterManda/avalanche-hackathon-grader
**Last updated:** 1 December 2026, from `README.md`, `src/`, `test/`, `docs/` and the event-day repository's history (21 commits on 28 November 2026). This repository has no issues or pull requests yet.
**Method:** deliverable-based WBS following the PMBOK definition and the 100% Rule (see workbreakdownstructure.com)

## Scope statement

The project delivers an automatic grading system for a one-day smart contract hackathon on the Avalanche Fuji testnet, run from a Google Sheet, first used at the Team1 x OKX Mini Hackathon in Johannesburg on 28 November 2026, and its publication as a reusable, documented open-source repository.

**In scope:** the automatic checks and scoring, the event forms and sheet, the advisory AI briefing for judges, the tests and security checks, the documentation, and the repository and Apps Script release.
**Out of scope:** grading the judges' half of the score (done by people, or on 28 November 2026 with AI assistance outside this code), the event itself (venue, catering, registration on Luma), paying prizes, and the participant pages and starter project (repository `team1-okx-mini-hackathon`).

## The WBS

Status: **Done** (with evidence) · **In progress** · **Planned** · **Planning package** (scope known, detail not yet)

- **1 Automatic checks**
  - 1.1 Input validation - Done
  - 1.2 Fuji deployment and transaction checks - Done
  - 1.3 Repository checks - Done
  - 1.4 Similarity and originality - Done
  - 1.5 Scoring rules and leaderboard - Done
- **2 Event forms and sheet**
  - 2.1 Team and judges forms with one-time setup - Done
  - 2.2 Prize payout and Builder Hub forms - Done
  - 2.3 Result tabs and locked writes - Done
  - 2.4 Hackathon menu and cut-off automation - Done
- **3 Judge briefing**
  - 3.1 Briefing prompt with untrusted-input containment - Done
  - 3.2 Anthropic API client and failure handling - Done
- **4 Quality and security assurance**
  - 4.1 Offline test suite - Done
  - 4.2 Lint and formatting configuration - Done
  - 4.3 Continuous integration workflow - In progress
  - 4.4 Security scanning: dependency audit, secret scan, CodeQL, Dependabot - In progress
  - 4.5 Threat model and security policy - Done
- **5 Documentation**
  - 5.1 README - Done
  - 5.2 Architecture decision records - Done
  - 5.3 Event-day runbook - Done
  - 5.4 Contributing guide and changelog - Done
  - 5.5 Work breakdown structure - Done
- **6 Release and operations**
  - 6.1 Event-day deployment, 28 November 2026 - Done
  - 6.2 Public repository with protected main - In progress
  - 6.3 Apps Script deployment of the restructured code - Planning package

```mermaid
flowchart TD
  P["Avalanche hackathon grader"]
  P --> E1["1 Automatic checks"]
  P --> E2["2 Event forms and sheet"]
  P --> E3["3 Judge briefing"]
  P --> E4["4 Quality and security assurance"]
  P --> E5["5 Documentation"]
  P --> E6["6 Release and operations"]
  E1 --> E11["1.1 Input validation"]
  E1 --> E12["1.2 Fuji checks"]
  E1 --> E13["1.3 Repository checks"]
  E1 --> E14["1.4 Similarity"]
  E1 --> E15["1.5 Scoring and leaderboard"]
  E2 --> E21["2.1 Team and judges forms"]
  E2 --> E22["2.2 Payout and Builder Hub forms"]
  E2 --> E23["2.3 Tabs and locked writes"]
  E2 --> E24["2.4 Menu and cut-off"]
  E3 --> E31["3.1 Prompt and containment"]
  E3 --> E32["3.2 API client"]
  E4 --> E41["4.1 Tests"]
  E4 --> E42["4.2 Lint and format"]
  E4 --> E43["4.3 CI"]
  E4 --> E44["4.4 Security scanning"]
  E4 --> E45["4.5 Threat model"]
  E5 --> E51["5.1 README"]
  E5 --> E52["5.2 ADRs"]
  E5 --> E53["5.3 Runbook"]
  E5 --> E54["5.4 Contributing and changelog"]
  E5 --> E55["5.5 WBS"]
  E6 --> E61["6.1 Event-day deployment"]
  E6 --> E62["6.2 Public repository"]
  E6 --> E63["6.3 Restructured deployment"]
```

## WBS Dictionary

The owner of every element is **Peter Manda**, the project's only author. No estimates are recorded.

### 1 Automatic checks

| Field               | Entry                                                                                                                                                                          |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Type                | Control account                                                                                                                                                                |
| Description         | Everything that turns one team submission into the automatic half of its score (50 points) and the flags judges see. Not included: the judges' half, and storing results (2.3) |
| Deliverables        | `src/Validate.js`, `src/Fuji.js`, `src/GitHub.js`, `src/Similarity.js`, `src/Scoring.js`, `src/Checks.js`                                                                      |
| Acceptance criteria | Every scoring rule is a pure function with a test; network checks label their own failures as failures to re-check                                                             |
| Milestones          | Used live on 28 November 2026; restructured 1 December 2026                                                                                                                    |
| Risks               | A public RPC or GitHub outage during the event: checks label the failure and the menu re-checks every team                                                                     |
| Evidence and links  | `test/validate.test.js`, `test/similarity.test.js`, `test/scoring.test.js`                                                                                                     |
| Status              | Done                                                                                                                                                                           |

| Code | Work package                           | Deliverable                                                                    | Acceptance criteria                                                                        | Evidence                                                                                        | Status |
| ---- | -------------------------------------- | ------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------- | ------ |
| 1.1  | Input validation                       | Repository-link, address, hash, cell and cut-off guards                        | Only github.com links with valid names; formulas written as text; late submissions refused | `src/Validate.js`, `test/validate.test.js`                                                      | Done   |
| 1.2  | Fuji deployment and transaction checks | Read-only RPC client with retries                                              | Code at the address scores 10; up to two successful transactions to the contract score 10  | `src/Fuji.js`                                                                                   | Done   |
| 1.3  | Repository checks                      | README, tests, access control, contract source and earlier-work evidence       | Caps on files, bytes and commits; vendor and test paths told apart                         | `src/GitHub.js`, `src/Scoring.js`, `test/scoring.test.js`                                       | Done   |
| 1.4  | Similarity and originality             | Token k-gram sketches, starter contract excluded                               | Renaming does not hide copying; unrelated contracts below 10%; starter not counted         | `src/Similarity.js`, `test/similarity.test.js`, [ADR 0003](adr/0003-token-sketch-similarity.md) | Done   |
| 1.5  | Scoring rules and leaderboard          | Totals, latest submission per team, judge averages, ranking, prize eligibility | One score per judge per team; test judges ignored; only a Fuji deployment is eligible      | `src/Scoring.js`, `test/scoring.test.js`                                                        | Done   |

### 2 Event forms and sheet

| Field               | Entry                                                                                                                                           |
| ------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| Type                | Control account                                                                                                                                 |
| Description         | The Google Forms participants and judges use, the sheet's tabs, and the operator's menu. Not included: the participant web pages (out of scope) |
| Deliverables        | `src/Forms.js`, `src/Sheets.js`, `src/Main.js`, `src/appsscript.json`                                                                           |
| Acceptance criteria | `setup()` refuses to run twice or over existing tabs; every write holds the script lock                                                         |
| Milestones          | Forms live on 28 November 2026                                                                                                                  |
| Risks               | Two triggers writing at once: the script lock serialises writes, and network calls stay outside it                                              |
| Evidence and links  | Event report of 28 November 2026 (11 teams scored); `docs/RUNBOOK.md`                                                                           |
| Status              | Done                                                                                                                                            |

| Code | Work package                              | Deliverable                                                   | Acceptance criteria                                                               | Evidence                                                              | Status |
| ---- | ----------------------------------------- | ------------------------------------------------------------- | --------------------------------------------------------------------------------- | --------------------------------------------------------------------- | ------ |
| 2.1  | Team and judges forms with one-time setup | Two forms, triggers and properties                            | Teams can register with name, track and members only                              | `buildTeamForm_`, `buildJudgeForm_`, `setup`                          | Done   |
| 2.2  | Prize payout and Builder Hub forms        | Two forms with answers in their own tabs                      | Wallet address entered twice; no private key ever asked for                       | `buildPayoutForm_`, `buildBuilderHubForm_`; both used after the event | Done   |
| 2.3  | Result tabs and locked writes             | Auto, Judges, Leaderboard, Fingerprints, Links, Briefing tabs | Re-checks append, never overwrite                                                 | `src/Sheets.js`, `processTeam_`                                       | Done   |
| 2.4  | Hackathon menu and cut-off automation     | Menu items and a scheduled close                              | At the cut-off the form closes, teams are re-checked and the leaderboard is built | `prepareFinish`, `closeAndFinalise`, `closeNow`                       | Done   |

### 3 Judge briefing

| Field               | Entry                                                                                                                |
| ------------------- | -------------------------------------------------------------------------------------------------------------------- |
| Type                | Control account                                                                                                      |
| Description         | The optional AI briefing for judges. Not included: any effect on scores, which the design forbids                    |
| Deliverables        | `src/Briefing.js`, [ADR 0004](adr/0004-ai-advises-never-scores.md)                                                   |
| Acceptance criteria | Team text cannot close its wrapper tags; refusals and errors become text; no scoring function reads the Briefing tab |
| Risks               | Prompt injection distorting a briefing: contained, and judges read the code too                                      |
| Evidence and links  | `test/briefing.test.js`                                                                                              |
| Status              | Done                                                                                                                 |

| Code | Work package                                     | Deliverable                                            | Acceptance criteria                                   | Evidence                | Status |
| ---- | ------------------------------------------------ | ------------------------------------------------------ | ----------------------------------------------------- | ----------------------- | ------ |
| 3.1  | Briefing prompt with untrusted-input containment | Prompt builder, system prompt, tag neutralising        | An injected closing tag appears once only, at the end | `test/briefing.test.js` | Done   |
| 3.2  | Anthropic API client and failure handling        | Request with refusal fallback, retry without it on 400 | Refusal, empty reply and cut-off reply handled        | `test/briefing.test.js` | Done   |

### 4 Quality and security assurance

| Field               | Entry                                                                                                                                                                               |
| ------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Type                | Control account                                                                                                                                                                     |
| Description         | The checks that prove the code works and stays safe. Not included: the security features inside the code (elements 1 to 3)                                                          |
| Deliverables        | `test/`, `eslint.config.js`, `.prettierrc.json`, `.github/workflows/`, `.github/dependabot.yml`, `.gitleaks.toml`, `.pre-commit-config.yaml`, `docs/THREAT_MODEL.md`, `SECURITY.md` |
| Acceptance criteria | `npm run check` passes locally and every workflow passes on GitHub                                                                                                                  |
| Risks               | A workflow that has never run may fail on first push: it is fixed in a pull request before protection is enabled                                                                    |
| Status              | In progress: local checks pass; the workflows have not run on GitHub yet                                                                                                            |

| Code | Work package                      | Deliverable                                              | Acceptance criteria                                           | Evidence                              | Status      |
| ---- | --------------------------------- | -------------------------------------------------------- | ------------------------------------------------------------- | ------------------------------------- | ----------- |
| 4.1  | Offline test suite                | 21 tests over the real `src/` files                      | `npm test` passes on Node 20 and 22                           | `test/`                               | Done        |
| 4.2  | Lint and formatting configuration | ESLint reading Apps Script's shared scope, Prettier      | `npm run lint` clean                                          | `eslint.config.js`                    | Done        |
| 4.3  | Continuous integration workflow   | `ci.yml`                                                 | Passes on the first pull request                              | `.github/workflows/ci.yml`            | In progress |
| 4.4  | Security scanning                 | `security.yml`, `codeql.yml`, Dependabot, pinned actions | Pass on the first pull request; actions pinned to commit SHAs | `.github/`                            | In progress |
| 4.5  | Threat model and security policy  | STRIDE threats mapped to controls and tests              | Every threat names its control and test                       | `docs/THREAT_MODEL.md`, `SECURITY.md` | Done        |

### 5 Documentation

| Field               | Entry                                                                                         |
| ------------------- | --------------------------------------------------------------------------------------------- |
| Type                | Control account                                                                               |
| Description         | Everything a reader needs to understand, run, change or audit the system                      |
| Deliverables        | `README.md`, `docs/adr/`, `docs/RUNBOOK.md`, `CONTRIBUTING.md`, `CHANGELOG.md`, `docs/WBS.md` |
| Acceptance criteria | Every claim is true of the code as committed, including how the score was produced on the day |
| Status              | Done                                                                                          |

| Code | Work package                     | Deliverable                                                    | Acceptance criteria                                    | Evidence                          | Status |
| ---- | -------------------------------- | -------------------------------------------------------------- | ------------------------------------------------------ | --------------------------------- | ------ |
| 5.1  | README                           | What, why, scoring table, architecture, quick start, standards | States what was done outside the code on the day       | `README.md`                       | Done   |
| 5.2  | Architecture decision records    | Five records with index                                        | Each gives context, decision, options and consequences | `docs/adr/`                       | Done   |
| 5.3  | Event-day runbook                | Before, during and after the event                             | Menu names match `src/Main.js`                         | `docs/RUNBOOK.md`                 | Done   |
| 5.4  | Contributing guide and changelog | Ground rules, workflow, version 1.0.0                          | Changelog in Keep a Changelog format                   | `CONTRIBUTING.md`, `CHANGELOG.md` | Done   |
| 5.5  | Work breakdown structure         | This document                                                  | 100% Rule check written out                            | `docs/WBS.md`                     | Done   |

### 6 Release and operations

| Field        | Entry                                                                                                               |
| ------------ | ------------------------------------------------------------------------------------------------------------------- |
| Type         | Control account                                                                                                     |
| Description  | Putting the system into use and the repository into public view. Not included: building the participant pages       |
| Deliverables | The event-day deployment, the public repository with branch protection, and a deployment of the restructured code   |
| Risks        | The restructured code has not yet run against Google: the first use starts with the test submissions in the runbook |
| Status       | In progress                                                                                                         |

| Code | Work package                                    | Deliverable                                               | Acceptance criteria                              | Evidence                                                                                             | Status           |
| ---- | ----------------------------------------------- | --------------------------------------------------------- | ------------------------------------------------ | ---------------------------------------------------------------------------------------------------- | ---------------- |
| 6.1  | Event-day deployment, 28 November 2026          | The original single-file script bound to the event sheet  | 11 teams scored; NixCredo confirmed winner       | Event report; 21 commits in the event-day repository (not published)                                 | Done             |
| 6.2  | Public repository with protected main           | GitHub repository, security features on, protected `main` | Required checks enforced on `main`               | To be recorded after the first push                                                                  | In progress      |
| 6.3  | Apps Script deployment of the restructured code | The `src/` modules pushed to a sheet's script             | The runbook's test submissions score as expected | Not yet started. Known: clasp push and `setup()`. Unknown: which sheet and event it will first serve | Planning package |

## 100% Rule check

- **1 Automatic checks:** validation, Fuji, repository, similarity and scoring are every input to the automatic 50 points and every flag; nothing else computes a score.
- **2 Event forms and sheet:** the four forms, the tabs and the menu are every part of the system a person touches.
- **3 Judge briefing:** prompt and client are the whole of the one AI feature.
- **4 Quality and security assurance:** tests, lint, CI, scanning and the threat model are every check in the repository.
- **5 Documentation:** every document in the repository is listed once.
- **6 Release and operations:** the past deployment, the repository and the next deployment are every release.
- **Found but not yet placed:** nothing.

## Change log

| Date            | Change      | Why                                    |
| --------------- | ----------- | -------------------------------------- |
| 1 December 2026 | WBS created | Publication of the restructured system |
