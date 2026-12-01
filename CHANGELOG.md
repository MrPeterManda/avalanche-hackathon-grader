# Changelog

All notable changes are recorded here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses [semantic versioning](https://semver.org/).

## [1.0.0] - 2026-12-01

The system that ran the Team1 x OKX Mini Hackathon on 28 November 2026, restructured for reuse and published.

### Changed

- One file became one module per concern, with every event setting in `src/Config.js`.
- Settings are read when a function runs, never when a file loads, because Apps Script does not promise a load order.
- Test-judge scores are left out of the leaderboard as well as the judges tab.

### Security

- Repository links are accepted only from github.com, and owner and repository names must meet GitHub's own rules before any request is built.
- Team text inside the AI briefing prompt can no longer close the tags that mark it as untrusted.
- GitHub error messages are fixed text and never echo a response body.
- The Apps Script manifest lists the exact OAuth scopes the script needs.

### Removed

- Event-day menu items for moving the cut-off and renaming the live forms.
