# 0003: Detect copying with token k-gram sketches

**Status:** Accepted, 28 November 2026

## Context

Teams may copy each other's contracts, rename variables and add comments. Every team also starts from the same starter contract, which must not count as copying. Comparisons must run inside Apps Script in seconds, with no external service.

## Decision

Each team's Solidity is reduced to tokens: identifiers become `I`, numbers `N`, and keywords and symbols stay; comments, strings, pragmas and imports are removed. Overlapping 9-token sequences are hashed with FNV-1a, sequences that also occur in the starter contract are dropped, and the 256 smallest hashes form the team's sketch. Two sketches estimate the Jaccard similarity of the full sets (the bottom-k MinHash estimate). Originality scores 10 at 25% similarity or below and 0 at 60% or above, linearly between; above 50% the pair is flagged for the judges.

## Options considered

- **Comparing text or diffs:** defeated by renaming and reformatting.
- **An external plagiarism service:** sends team code to a third party and needs an account.

## Consequences

Renaming and comments do not hide copying, and keeping the starter is not penalised. Each team stores one short sketch in a hidden tab, so a new team is compared with all earlier ones in one pass. The estimate is less reliable for very short contracts, so the flag is for judges to look at.
