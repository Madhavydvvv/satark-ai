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
This repository is a TypeScript monorepo managed with pnpm workspaces.

| Folder | What it is |
|---|---|
| `artifacts/scamshield-web` | React + Vite web app (paste a message, get a risk explanation) |
| `artifacts/api-server` | Express API used by the web and mobile apps |
| `artifacts/scamshield-mobile` | Expo (React Native) app |
| `artifacts/mockup-sandbox` | Vite sandbox for UI mockups |
| `lib/*` | Shared packages: API spec, generated client and Zod schemas, database schema |

### Requirements
- **Node.js 24** (the version the project is developed on).
- **pnpm 10.** Install it with `npm install -g pnpm`, or run commands as `npx pnpm@10 ...`. npm and yarn are blocked by a `preinstall` check, so `npm install` will fail with "Use pnpm instead".

### Install and check
```bash
pnpm install
pnpm run typecheck   # type-checks the shared libs and every app
pnpm run build       # typecheck, then build every package
```

There is **no test runner yet**: `typecheck` and `build` are the only checks. Adding tests is on the roadmap.

### Run the web app
The web app needs `PORT` and `BASE_PATH`; without them Vite stops with "PORT environment variable is required".

```bash
cd artifacts/scamshield-web
PORT=5173 BASE_PATH=/ pnpm run dev
```

Then open http://localhost:5173.

### Run the API server
```bash
cd artifacts/api-server
PORT=8080 pnpm run dev
```

Check it is up with `curl http://localhost:8080/api/healthz`, which returns `{"status":"ok"}`. The server starts without any keys, but some features need these environment variables:

| Variable | Needed for |
|---|---|
| `AI_INTEGRATIONS_GEMINI_BASE_URL`, `AI_INTEGRATIONS_GEMINI_API_KEY` | `/api/analyze` (the server logs a warning and this endpoint fails without them) |
| `GOOGLE_SAFE_BROWSING_API_KEY` | Link reputation checks |
| `INBOUND_WEBHOOK_SECRET` | The inbound email webhook |
| `DATABASE_URL` | Only for `pnpm --filter @workspace/db run push` (database schema changes) |

Never commit real keys. Use your own test keys in your shell or a local `.env` that stays out of git.

### Known limitation: macOS
`pnpm-workspace.yaml` removes the macOS (and Windows) native builds of rollup, lightningcss and Tailwind's oxide, because the project is hosted on Linux x64. On a Mac this means:

- `pnpm install`, `pnpm run typecheck` and the API server work.
- The web app's `pnpm run dev` and `pnpm run build` fail with `Cannot find module @rollup/rollup-darwin-arm64`.

For now, use Linux (or WSL, a Linux container or a cloud dev environment) to run the web app. Please don't change the overrides in a docs or feature PR; open an issue if you want to discuss supporting macOS.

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
