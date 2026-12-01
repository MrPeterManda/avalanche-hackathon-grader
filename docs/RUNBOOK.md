# Event-day runbook

Steps for the person running the grader on the day. Times are examples from an event with a 09:00 start and a 15:20 cut-off.

## The week before

| #   | Step                                                                                                                                                                                   | Check                                                  |
| --- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------ |
| 1   | Set `EVENT` in `src/Config.js`: name, start, cut-off, tracks, each track's minimum demo, and the organisers, privacy contact and retention period shown in every form's privacy notice | `npm run check` passes                                 |
| 2   | Push to the sheet's script with clasp and run `setup()` from the editor                                                                                                                | Links tab lists the team and judges forms              |
| 3   | Submit the team form yourself with a test team and a known Fuji contract                                                                                                               | A row appears on the Auto tab with the expected scores |
| 4   | Submit the judges form under a judge name starting with `test` (any case)                                                                                                              | No row is added to the Judges tab                      |
| 5   | Keep the sheet private to the organisers                                                                                                                                               | Sharing shows organisers only                          |

## On the day

| #   | When                          | Step                                                                                                                                                                                                                                                                       |
| --- | ----------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Doors open                    | Share the team form link. Teams can register with name, track and members only. Send the judges form link to the judges only                                                                                                                                               |
| 2   | During the build              | Watch the Auto tab. "Fuji check failed" is the network: use **Re-check every team**. "Repository could not be read" is the network when the note mentions a rate limit, and the team's own problem when it says "not found or not public" (a private repository or a typo) |
| 3   | An hour before the cut-off    | **Prepare the finish**: creates the prize payout and Builder Hub forms and schedules the close                                                                                                                                                                             |
| 4   | Cut-off                       | The team form closes, every team is re-checked and the leaderboard is built without anyone clicking. **Close submissions and finalise now** does the same by hand                                                                                                          |
| 5   | Judging                       | Judges use the judges form; **Refresh judge team list** if a team is missing; **Build leaderboard** after the last score                                                                                                                                                   |
| 6   | After the winner is confirmed | Send the payout form to the winning team only; share the Builder Hub form with every participant                                                                                                                                                                           |

## After the event

- Share results by copying the leaderboard into a separate document. Never share the sheet: it holds participants' names, emails and wallet addresses.
- Do not run **Re-check every team** or **Close submissions and finalise now** after the event. They read repositories as they are now, not as they were at the cut-off. **Build leaderboard** is safe: it reads the tabs only.
- Remove `GITHUB_TOKEN` and `ANTHROPIC_API_KEY` from Script Properties, and revoke the GitHub token.
- Delete the payout answers once the prize is paid and confirmed.
