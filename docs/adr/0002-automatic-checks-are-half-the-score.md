# 0002: Automatic checks are half the score, judges the other half

**Status:** Accepted, 28 November 2026

## Context

The published judging brief weighted functionality and deployment 40, usefulness 25, technical quality 20 and differentiation 15. Some of each can be measured by a machine; some only a person can judge.

## Decision

50 points come from automatic checks and 50 from judges:

| Brief criterion                     | Automatic                          | Judges        |
| ----------------------------------- | ---------------------------------- | ------------- |
| Functionality and deployment (40)   | 20: deployment 10, transactions 10 | 20: live demo |
| Usefulness and problem clarity (25) | 5: why-blockchain answer           | 20            |
| Technical quality (20)              | 15: README, tests, access control  | 5             |
| Differentiation (15)                | 10: originality                    | 5: potential  |

Only a team with a working Fuji deployment is eligible for a prize.

## Consequences

Half the score is known during the event, so teams can improve it (on the day they saw it on the participant page, which is not part of this repository). The automatic half rewards evidence (a contract, transactions, tests), which favours finished work over slides. The why-blockchain check measures length only (an accepted risk in the threat model). On the day, live demonstrations were dropped and the judges' half was graded with AI assistance outside this code; the split itself held.
