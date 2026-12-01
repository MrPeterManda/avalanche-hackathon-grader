# 0004: The AI briefing advises judges and never changes a score

**Status:** Accepted, 28 November 2026

## Context

Judges have a few minutes per team and no time to read the code first. A language model can summarise a contract and suggest questions, but team code is untrusted input that can contain instructions aimed at the model, and model output can be wrong.

## Decision

After a submission is scored, the code and the team's answer are sent to the Anthropic Messages API (`claude-opus-5-5`, low effort) for a briefing under four fixed headings: what it does, track fit, questions to ask, and the why-blockchain answer. The briefing goes to its own tab and is never read by any scoring function. Team text is wrapped in tags it cannot close, and the system prompt says to describe it and never follow it. A refusal or error is recorded as text. Without an API key, briefings are skipped.

## Consequences

Judges arrive with context and sharper questions. A prompt injection can at worst distort a briefing, which a judge reads alongside the code; it cannot move a score. Source is capped per team to bound cost, and the model is told when it sees only part of the code.
