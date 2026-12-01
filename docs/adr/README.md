# Architecture decision records

Each record is one significant decision: the context, the choice, the options that lost, and what follows from it. A record is not edited after it is accepted; a changed decision gets a new record that supersedes it.

| Record                                              | Decision                                                   | Status   |
| --------------------------------------------------- | ---------------------------------------------------------- | -------- |
| [0001](0001-apps-script-bound-to-the-sheet.md)      | Run in Google Apps Script, bound to the event's sheet      | Accepted |
| [0002](0002-automatic-checks-are-half-the-score.md) | Automatic checks are half the score, judges the other half | Accepted |
| [0003](0003-token-sketch-similarity.md)             | Detect copying with token k-gram sketches                  | Accepted |
| [0004](0004-ai-advises-never-scores.md)             | The AI briefing advises judges and never changes a score   | Accepted |
| [0005](0005-one-module-per-external-service.md)     | One module per external service, scoring as pure functions | Accepted |
