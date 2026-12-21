# Contributing to Satark AI

Thank you for helping make scam-checking easier for people in India. Contributions of all sizes are welcome: code, tests, Hindi/Hinglish translations, anonymised scam-pattern examples, documentation and accessibility improvements.

## Before you start
- Look for issues labelled `good first issue` or `help wanted`.
- Comment on the issue you want to work on so effort is not duplicated.
- For a new feature, open an issue first and describe the user problem it solves.

## Safety and privacy rules (important)
- Never commit real OTPs, passwords, PINs, bank/card numbers, Aadhaar/PAN details, private phone numbers or live scam links with tracking tokens.
- Scam examples must be anonymised and clearly marked as samples. Replace real names, numbers and domains with placeholders such as `example-bank.test` where possible.
- Do not add features that help create, send or improve scam messages. This project is defensive only.

## Development
This is a TypeScript/pnpm workspace.

```bash
pnpm install
pnpm run   # lists available scripts; use the dev/test/build scripts defined in package.json
```

- Keep changes small and focused on one issue.
- Add or update tests for behaviour changes.
- Match the existing code style; run the project's lint/typecheck/test scripts before opening a PR if they exist.

## Pull requests
- Link the issue your PR addresses.
- Explain what changed, why, and how you tested it.
- Add screenshots for UI changes.
- Be patient and kind in review; maintainers aim to respond within a few days.

## Translations
Hindi and Hinglish strings should be simple, respectful and easy to understand for a first-time smartphone user. Avoid literal word-for-word translation where a natural phrase is clearer.

## Code of conduct
Be respectful and constructive. Harassment, spam and deceptive contributions are not welcome and may be removed.
