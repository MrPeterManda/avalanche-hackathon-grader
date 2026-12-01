# Avalanche hackathon grader

[![CI](https://github.com/MrPeterManda/avalanche-hackathon-grader/actions/workflows/ci.yml/badge.svg)](https://github.com/MrPeterManda/avalanche-hackathon-grader/actions/workflows/ci.yml)
[![Security](https://github.com/MrPeterManda/avalanche-hackathon-grader/actions/workflows/security.yml/badge.svg)](https://github.com/MrPeterManda/avalanche-hackathon-grader/actions/workflows/security.yml)
[![CodeQL](https://github.com/MrPeterManda/avalanche-hackathon-grader/actions/workflows/codeql.yml/badge.svg)](https://github.com/MrPeterManda/avalanche-hackathon-grader/actions/workflows/codeql.yml)

Automatic scoring for a one-day smart contract hackathon on the Avalanche Fuji testnet, run from a Google Sheet. Teams submit a form, and as soon as the checks finish the sheet shows whether their contract is deployed, whether their transactions reached it, what their repository contains, how similar their code is to every other team's, and a briefing for the judges.

It was built for the **Team1 x OKX Mini Hackathon** in Johannesburg on 28 November 2026, hosted at WeThinkCode_ with Africa's Blockchain Club: 41 participants, 11 teams, 8 contracts deployed on Fuji. This repository is the same system restructured and documented after the event so that it can be reused and studied.

## Why

Judging a hackathon by hand is slow and uneven. By the time judges have opened eleven repositories, the teams have left, and two judges rarely look for the same things. This system checks the facts a machine can check (is the contract there, did the transactions succeed, is there a README, tests, access control, is the code the team's own) the same way for every team, as soon as they submit. On the day, teams looked up their automatic score on the event's participant page (a separate repository that read these results) and fixed what was missing. Judges spend their time on what only a person can judge.

## How a submission is scored

The total is out of 100: 50 from automatic checks and 50 from the judges.

| Check            | Points | How                                                                                                                                            |
| ---------------- | ------ | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| Deployment       | 10     | Contract code exists at the submitted address on Fuji (`eth_getCode`)                                                                          |
| Transactions     | 10     | Up to two transactions that succeeded and were sent to that contract (`eth_getTransactionReceipt`)                                             |
| Why a blockchain | 5      | The team's written answer, by length                                                                                                           |
| README           | 5      | A README in the team's own code, not a placeholder                                                                                             |
| Tests            | 5      | At least one test file in a project language, outside dependencies and framework examples                                                      |
| Access control   | 5      | A known library, an `only...` modifier, or a check on `msg.sender`, in the team's own code: lines that match the starter contract do not count |
| Originality      | 10     | Highest similarity to any other team: full marks at 25% or below, none at 60% or above                                                         |
| Judges           | 50     | Live demo 20, usefulness 20, technical 5, potential 5; each judge's latest score counts once and the scores are averaged                       |

Repositories are read as they stood at their last commit before the cut-off; copied libraries and the example files that Hardhat, Foundry and Remix create are left out. Judges also see flags that are not scored: a repository or commits from before the event, a contract address another team used, a resubmission that changed the repository or contract, and similarity of 50% or more.

**How it was used on the day.** The automatic checks ran on every submission. Live demonstrations were dropped on the day, so the second 50 points were graded with AI assistance from each team's code, written answer and results on Fuji, against the same four criteria for every team, and entered through the judges form. That grading was done outside this code. The judges confirmed the winner from the teams with all 50 automatic points.

## Architecture

```mermaid
flowchart LR
  T[Team submission form] -->|onTeamSubmit| C[Checks.js]
  C --> F[Fuji.js: Avalanche Fuji RPC]
  C --> G[GitHub.js: GitHub REST API]
  C --> S[Similarity.js]
  C -->|locked write| W[(Google Sheet: Auto, Fingerprints)]
  C --> B[Briefing.js: Anthropic Messages API]
  B -->|locked write| W
  J[Judges form] -->|onJudgeSubmit| W
  W --> L[Leaderboard]
```

| File                | Responsibility                                                                                                   |
| ------------------- | ---------------------------------------------------------------------------------------------------------------- |
| `src/Config.js`     | Every event setting: name, times, tracks, questions, thresholds, limits. The only file to change for a new event |
| `src/Validate.js`   | The boundary for untrusted input: repository links, addresses, hashes, cell values                               |
| `src/Similarity.js` | Token k-gram sketches and the similarity estimate between teams                                                  |
| `src/Scoring.js`    | Scoring rules, earlier-work flags and the leaderboard, as pure functions                                         |
| `src/Fuji.js`       | Read-only Fuji JSON-RPC with retries                                                                             |
| `src/GitHub.js`     | Read-only GitHub REST API: tree, contract source, commits                                                        |
| `src/Briefing.js`   | The advisory AI briefing for judges                                                                              |
| `src/Checks.js`     | One submission end to end: network checks outside the lock, sheet writes inside it                               |
| `src/Forms.js`      | The four Google Forms and reading their responses                                                                |
| `src/Sheets.js`     | Tabs, the script lock and messages to the operator                                                               |
| `src/Main.js`       | Setup, the Hackathon menu and the form triggers                                                                  |

Each external service sits behind one file, and everything that decides a score is a pure function covered by the offline tests. The decisions behind this design are recorded in [docs/adr](docs/adr/README.md).

## Quick start

You need Node.js 22 or later, a Google account and [clasp](https://github.com/google/clasp).

```bash
git clone git@github.com:MrPeterManda/avalanche-hackathon-grader.git
cd avalanche-hackathon-grader
npm ci
npm run check          # lint, offline tests, dependency audit
```

To run an event:

1. Create a Google Sheet and open **Extensions > Apps Script**. Copy the script ID from **Project Settings** into `.clasp.json` (see `.clasp.json.example`), then run `npx @google/clasp push`.
2. In **Project Settings > Script Properties**, add `GITHUB_TOKEN`: a fine-grained token with read-only access to public repositories. It lifts GitHub's limit of 60 requests an hour. Optionally add `ANTHROPIC_API_KEY` for the judge briefings; without it the briefings are skipped and nothing else changes.
3. Edit `src/Config.js` for your event, push again, and run `setup()` once from the editor. It creates the team and judges forms, the result tabs and the triggers, and puts the form links on the Links tab.

[docs/RUNBOOK.md](docs/RUNBOOK.md) covers the event day itself: before doors open, during the build, the cut-off, and after.

## Engineering standards

| Area     | What is in place                                                                                                                                                          |
| -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Plan     | [Work breakdown structure](docs/WBS.md) and [architecture decision records](docs/adr/README.md)                                                                           |
| Quality  | ESLint and Prettier, offline tests with the Node test runner on Node 22 and 24, pre-commit hooks                                                                          |
| Security | [Threat model](docs/THREAT_MODEL.md), [security policy](SECURITY.md), CodeQL, dependency audit, Gitleaks over the full history, Dependabot, actions pinned to commit SHAs |
| Workflow | Protected `main`, pull requests with required checks, code owners, [contributing guide](CONTRIBUTING.md), [changelog](CHANGELOG.md)                                       |

## Licence

[MIT](LICENSE)
