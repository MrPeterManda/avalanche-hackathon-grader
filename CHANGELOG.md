# Changelog

All notable changes are recorded here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses [semantic versioning](https://semver.org/).

## [Unreleased]

### Changed

- The team form's privacy notice says, when briefings are on, that repository code and the why-blockchain answer go to Anthropic, an AI service outside South Africa.
- `setup()` and the follow-up forms refuse to run until the privacy contact is set.
- Briefings run only if the team form was built with the AI notice: adding the key after `setup()` no longer sends code without telling teams.
- A redundant assignment that newer ESLint versions report is removed.

## [1.0.0] - 2026-12-01

The system that ran the Team1 x OKX Mini Hackathon on 28 November 2026, restructured for reuse and published.

### Changed

- One file became one module per concern, with every event setting in `src/Config.js`.
- Settings are read when a function runs, never when a file loads, because Apps Script does not promise a load order.

Scoring rules that differ from the event-day version, found in review after the event:

- The starter contract no longer earns the 5 access-control points, kept as it is or with lines added: lines that match the starter are taken out before the check.
- Copied libraries are treated as dependencies wherever they sit (Remix `.deps/`, an npm scope such as `@openzeppelin/`, an `openzeppelin` folder), and the example files Hardhat, Foundry and Remix create are neither compared nor scored.
- A repository is read as it stood at its last commit before the cut-off, so commits pushed during the final re-check do not count.
- One oversized file is skipped instead of ending the read of the others.
- A placeholder such as `test/.gitkeep` is not a test file.
- Equal totals share a rank on the leaderboard.
- Similarity is measured against the newest submission of each other team, so code a team has replaced stops counting.
- Comments and strings are removed in one pass, so a web address inside a string no longer hides the code after it.
- Judge names starting with "test", in any case, are checks of the system: they are not recorded and never count.

Operation:

- The final re-check runs in rounds: the next round is booked before any work starts, so an error or the six-minute limit cannot strand the close, and the leaderboard is built when every team is re-checked (or after five rounds). Fired one-off triggers are removed.
- A re-check that fails on the network keeps the team's earlier row instead of replacing it with zeros.
- Columns that hold team names and links are plain text, so a name such as "3.0" is not turned into a number.
- Only a listed track is shown to the AI briefing.
- Every form ends with a privacy notice (POPIA section 18): who collects the answers, why, who sees them and how long they are kept, set in `EVENT` in `src/Config.js`.
- Briefings are written only for teams that have submitted a repository, and a repository that could not be read is reported as such and retried.

### Security

- Repository links are accepted only from github.com, and owner and repository names must meet GitHub's own rules before any request is built.
- Team text inside the AI briefing prompt can no longer close the tags that mark it as untrusted.
- GitHub error messages are fixed text and never echo a response body.
- The Apps Script manifest lists the exact OAuth scopes the script needs.

### Removed

- Event-day menu items for moving the cut-off and renaming the live forms.
