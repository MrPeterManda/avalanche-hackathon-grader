# Contributing

Thank you for improving the grader. These rules keep scoring fair and participants' data safe.

## Ground rules

1. **No participant data in the repository.** No names, email addresses or wallet addresses of real people, in code, tests, issues or commits. Tests use made-up teams.
2. **Every change goes through a pull request.** `main` is protected; the CI, Security and CodeQL checks must pass.
3. **A change to scoring comes with a test** that pins the new rule, in `test/scoring.test.js` or beside it.
4. **Team input is untrusted.** Anything a team types reaches a URL, a cell or a prompt only through `src/Validate.js`.
5. **Never edit the script in the Apps Script editor.** Change it here and push with clasp, so the repository stays the record of what ran.

## Making a change

```bash
git checkout main && git pull
git checkout -b fix/short-description     # or feature/, docs/
npm ci
# make the change
npm run check                             # lint, tests, dependency audit
git commit                                # imperative subject; body says why
git push -u origin fix/short-description
```

Open a pull request, fill in the template and update `CHANGELOG.md`.

## Style

- Apps Script runs every file in `src/` in one global scope. Internal functions end in an underscore; functions without one are entry points for the menu, triggers or editor.
- No file reads another file's settings when it loads: Apps Script does not promise a load order.
- Prettier formats the code; ESLint must be clean.
- Comments say why, not what. British English in the docs.
