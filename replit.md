# Workspace

## Overview

pnpm workspace monorepo using TypeScript. Each package manages its own dependencies.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)

## Key Commands

- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- `pnpm --filter @workspace/api-server run dev` — run API server locally

See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details.

## Satark AI (formerly ScamShield AI)
Multi-artifact scam detection product for India:
- **artifacts/api-server** — Express + Gemini + Google Safe Browsing. Endpoints: `/api/analyze` (category-aware UPI/SMS/WhatsApp/Email/Link/Other), `/api/email/sync` (Gmail OAuth scan via Replit connector — currently 403 because the Replit Gmail connector only grants `gmail.send` + addons scopes, not `gmail.readonly`), `/api/email/inbound` (Mailgun/SendGrid-style webhook, requires `INBOUND_WEBHOOK_SECRET` via `x-satark-secret` header), `/api/email/forwarded` (lists in-memory forwarded inbox, same auth).
- **artifacts/scamshield-web** — React/Vite paste-and-scan UI at `/`.
- **artifacts/scamshield-mobile** — Expo app with real Android SMS + Call log integration (`react-native-get-sms-android`, `react-native-call-log`). On Android: requests READ_SMS + READ_CALL_LOG via Settings, loads inbox via `lib/deviceLogs.ts`, switches `ScansContext` to live items. Falls back to demo data on iOS/web/Expo Go. Requires EAS dev client / APK build to actually load native modules. Package id `ai.satark.app`, scheme `satark-ai`. New arch disabled for native module compat.
