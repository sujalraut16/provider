# Architecture

## System diagram

```mermaid
flowchart LR
  U[Visitor] --> UI[React workload form]
  UI -->|plain-English text| I[/api/intake/]
  I -->|JSON + schema validation| O[OpenAI-compatible LLM]
  I --> UI
  UI -->|reviewed workload| R[/api/reports/]
  R --> E[Deterministic cost engine]
  E --> DB[(Neon Postgres)]
  DB --> P[/report/id/]
  P --> OG[Dynamic Open Graph image]
  UI -->|email after results| L[/api/leads/]
  L --> DB
  L --> M[Resend email]
```

## Data flow

1. The browser stores the workload in `localStorage`.
2. Plain-English text is sent to `/api/intake` with a 4,000-character limit and per-IP rate limit.
3. The server reserves a small estimated amount from a database-backed daily spend budget, calls the configured LLM, and validates JSON with Zod.
4. Invalid, timed-out, or disabled AI responses fall back to the manual form.
5. The user reviews and edits every extracted field before calculation.
6. `/api/reports` validates the workload and runs deterministic model selection and savings math.
7. The public report is stored in Neon. Email and company values are stored separately and are never included in the public JSON.
8. `/report/[id]` loads only the public report and generates a dynamic OG image.

## Stack rationale

Next.js App Router was chosen because it provides server-only API routes, dynamic metadata, and OG image generation in one TypeScript project. React provides accessible form state and a responsive results dashboard. Neon provides a real Postgres backend without a separate service. Resend provides transactional email. Zod validates both LLM and lead input.

## Cost and latency bounds

- AI intake is capped at 4,000 characters and 1,200 output tokens.
- The server applies an IP limit of eight intake calls per minute.
- The daily LLM budget is atomically reserved in Neon; a cap hit returns a clear 429 response.
- The OpenAI call has a 12-second timeout.
- The UI can always calculate manually with no LLM key.
- Cost calculation is synchronous and deterministic, so report creation does not depend on a model call.

## Scaling to 10,000 reports/day

At 10,000 reports/day, I would move rate limiting and the LLM budget to Redis/Upstash, add database indexes, and batch report writes. I would cache immutable model and pricing data, add queue-backed email delivery, and store generated OG images in Blob Storage. I would also add observability for API latency, LLM failures, daily spend, report completion, and lead conversion.
