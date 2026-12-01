# Security policy

The grader reads code and transactions submitted by the public, holds a GitHub token and, optionally, an Anthropic API key, and its sheet holds participants' names and, after the event, prize winners' email and wallet addresses. Security reports are welcome and handled first.

## Reporting a vulnerability

**Do not open a public issue.** Report privately through GitHub: **Security > Report a vulnerability** on this repository. Say what you found, how to reproduce it, and what an attacker could do with it.

| Step                             | Target time                                |
| -------------------------------- | ------------------------------------------ |
| Acknowledgement                  | 3 working days                             |
| First assessment and severity    | 7 working days                             |
| Fix for a critical or high issue | 14 days, or a documented mitigation sooner |

You will be credited in the advisory unless you ask not to be.

## In scope

- Everything in this repository, including the GitHub Actions workflows
- Anything that lets a team change its own or another team's score, read another team's private data, or make the grader call a host other than Fuji, GitHub or Anthropic
- Prompt injection that makes a judge briefing say something the code does not support
- Leaks of the GitHub token, the Anthropic key or participants' personal information

## Out of scope

- Google Apps Script, Google Forms, GitHub, the Fuji RPC endpoint and the Anthropic API themselves; report those to their owners
- A deployment whose operator shared the sheet or the script with people who should not have it

## How it is protected

[docs/THREAT_MODEL.md](docs/THREAT_MODEL.md) lists each asset, threat and control. In short: all team input the script uses passes through `src/Validate.js` before it reaches a URL, a cell or a prompt; requests go only to fixed hosts; secrets live only in Script Properties; the AI briefing is advisory and cannot change a score; and every pull request runs the tests, a dependency audit, CodeQL and a Gitleaks scan of the full history.

## Supported versions

Only the current `main` branch receives security fixes.
