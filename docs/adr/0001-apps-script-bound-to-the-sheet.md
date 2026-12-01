# 0001: Run in Google Apps Script, bound to the event's sheet

**Status:** Accepted, 28 November 2026

## Context

The organisers already work in Google Sheets and Forms, the event lasts one day, and there is no budget or time to host and secure a web service. Judges need a form on their phones and a leaderboard they can read.

## Decision

The grader is an Apps Script project bound to the event's Google Sheet. Teams and judges submit Google Forms; triggers run the checks; results land in tabs of the same sheet.

## Options considered

- **A hosted web app** (for example on Fly.io): full control, but a server, a database, logins and a deployment to secure for one day of use.
- **GitHub Actions on each team's repository:** needs every team to add a workflow, and cannot read the judges' scores.

## Consequences

No server to run or secure, and Google handles sign-in and form hosting. The cost is Apps Script's limits: a six-minute run time, no npm packages at run time, and one global scope. Bulk jobs have a time budget, and the code is split into files by concern with a naming convention (ADR 0005).
