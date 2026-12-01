# Changelog

All notable changes are recorded here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses [semantic versioning](https://semver.org/).

## [1.0.0] - 2026-12-01

The system that ran the Team1 x OKX Mini Hackathon on 28 November 2026, restructured for reuse and published.

### Changed

- One file became one module per concern, with every event setting in `src/Config.js`.
- Settings are read when a function runs, never when a file loads, because Apps Script does not promise a load order.

Scoring rules that differ from the event-day version, found in review after the event:

- Keeping the starter contract unchanged no longer earns the 5 access-control points; the starter already has an owner check.
- Libraries that Remix keeps in `.deps/` are treated as dependencies, not as the team's own contract code.
- Similarity is measured against the newest submission of each other team, so code a team has replaced stops counting.
- Comments and strings are removed in one pass, so a web address inside a string no longer hides the code after it.
- Judge names starting with "test", in any case, are checks of the system: they are not recorded and never count.

Operation:

- If the close at the cut-off runs out of time, it continues a minute later with the teams it did not reach, and builds the leaderboard only when every team is re-checked. Fired one-off triggers are removed.
- Briefings are written only for teams that have submitted a repository, and a repository that could not be read is reported as such and retried.

### Security

- Repository links are accepted only from github.com, and owner and repository names must meet GitHub's own rules before any request is built.
- Team text inside the AI briefing prompt can no longer close the tags that mark it as untrusted.
- GitHub error messages are fixed text and never echo a response body.
- The Apps Script manifest lists the exact OAuth scopes the script needs.

### Removed

- Event-day menu items for moving the cut-off and renaming the live forms.
