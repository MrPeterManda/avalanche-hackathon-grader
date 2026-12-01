# 0005: One module per external service, scoring as pure functions

**Status:** Accepted, 1 December 2026

## Context

The event-day version was one 1,200-line file. It worked, but a reader could not see where untrusted input entered, which code decided a score, or what talked to the network.

## Decision

Each external service has one file (`Fuji.js`, `GitHub.js`, `Briefing.js`, `Sheets.js`, `Forms.js`). Every rule that decides a score, a flag or the ranking lives in `Scoring.js`, `Similarity.js` or `Validate.js` as a pure function with no Google service calls. Event settings live only in `Config.js`. The tests load the real `src/` files into one context, as Apps Script does, and call the pure functions offline.

## Consequences

The scoring rules are tested without a Google account, and a change to a service touches one file. Apps Script's single global scope means names must not clash; internal functions end in an underscore, and ESLint reads the declared names so a misspelt reference still fails.
