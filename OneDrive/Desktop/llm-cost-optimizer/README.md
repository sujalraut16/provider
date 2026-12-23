# CostLens

CostLens is a free LLM cost optimizer for engineers and founders who need to understand whether a cheaper model, caching, batch pricing, routing, or committed capacity can reduce their API bill. It accepts a plain-English workload or a reviewable manual form, calculates deterministic savings, stores a privacy-safe public report, and offers email capture after results.

The app is a custom Next.js/TypeScript build. Three screenshots are in [public/screenshots](public/screenshots), and the demo-video link will be added when the deployed URL is recorded.

## Quick start

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

```bash
npm run lint
npm run typecheck
npm test
npm run build
```

## Environment variables

Copy `.env.example` to `.env.local`. `DATABASE_URL` enables Neon storage, `OPENAI_API_KEY` enables AI intake, and `RESEND_API_KEY` plus `RESEND_FROM_EMAIL` enable transactional email. The app works with the manual form when AI is disabled.

## Deploy

The project is deployed on Vercel at https://llm-cost-optimizer-beta-flame.vercel.app.

## Decisions

1. **Next.js App Router:** server APIs, metadata, and dynamic OG images live in one deployable project.
2. **Deterministic cost engine:** only intake uses AI; pricing, tier checks, and savings math stay testable and reproducible.
3. **Neon + Resend:** a real Postgres backend and transactional email are available through server-only environment variables.
4. **In-memory fallback for local development:** local reports work without a database, while production uses Neon.
5. **Sequential lever order:** downgrade → cache → batch → routing → committed capacity, with non-overlapping capacity and batch shares.

## Screenshots

- [Landing and plain-English intake](public/screenshots/landing.svg)
- [Workload review form](public/screenshots/workload.svg)
- [Optimization report](public/screenshots/report.svg)
