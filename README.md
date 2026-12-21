# Satark AI — Scam Shield for India

Satark AI helps people in India check suspicious messages and links before they act on them. Paste a message or link and get a plain-language risk explanation in English or Hindi — what looks wrong, why it matters, and what to do next.

> **Status:** Early development. Satark AI gives guidance, not a guarantee. Never share an OTP, password, PIN or bank detail with anyone, even if a tool or a caller says it is safe.

## Why this exists
Scam messages in India often use urgency, fear and familiar names — fake bank/KYC alerts, UPI collect requests, job offers, delivery charges, lottery and investment promises. Many people can spot these in English but not in Hinglish or Hindi, and generic spam filters do not explain *why* something is risky. Satark AI focuses on explanation, in the language people actually receive these messages in.

## What it aims to check
- Suspicious links: shortened URLs, lookalike domains, mismatched sender/brand names
- Urgency and fear tactics: account-block threats, deadlines, arrest/legal threats
- Money traps: UPI collect requests, advance fees, fake refunds, investment doubling claims
- Impersonation: bank, courier, government, employer and family-emergency patterns
- Hindi, Hinglish and English message patterns

## Privacy first
- Do not paste OTPs, passwords, PINs, full bank/card numbers or Aadhaar/PAN details into any checker, including this one.
- Sample scam messages shared in issues must be anonymised: remove names, phone numbers, account details and real links' tracking tokens.

## Getting started
This repository is a TypeScript/pnpm workspace.

```bash
pnpm install
# Check the scripts in package.json for the current dev/build/test commands
pnpm run
```

Exact run commands will be documented here once the consolidated repository layout is finalised.

## Contributing
Contributions are welcome — code, tests, Hindi translations, scam-pattern examples (anonymised), documentation and accessibility fixes. Please read [CONTRIBUTING.md](CONTRIBUTING.md) and look for issues labelled `good first issue`.

## Roadmap
- [ ] Consolidated public repository with tests and CI
- [ ] Documented scam-pattern dataset format with anonymised examples
- [ ] Hindi and Hinglish explanation strings
- [ ] Risk-score explanations with clear "what to do next" steps
- [ ] False-positive / false-negative reporting flow

## Licence
MIT — see [LICENSE](LICENSE).
