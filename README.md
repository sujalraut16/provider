# Prowider mini lead distribution (Next.js + PostgreSQL)

## Setup
1. Create a PostgreSQL database (e.g. Neon).
2. `cp .env.example .env` and fill in the values.
3. `npm install && npm run db:setup && npm run dev`

## Deploy (Vercel)
Push to GitHub, import in Vercel, add the three env variables, deploy. Run `db:setup` once against the same database.

## API
- `POST /api/leads` {name,mobile,city,service,description}: 201, 400, or 409 duplicate
- `GET /api/dashboard?q=&service=&page=`
- `POST /api/subscribe` {providerId}: creates a pending payment
- `POST /api/webhook/payment-success` {eventId,paymentId,status: success|failed}, header `x-signature` = HMAC-SHA256 of raw body
- `POST /api/admin` (header `x-admin-key`): test panel actions

## Database design
services, providers, provider_services, rules (allocation rules and rotation position), leads, assignments, payments, payment_events.

## Allocation
Mandatory providers come first. Remaining slots rotate through the pool, starting after the last pick (stored in `rules`), skipping inactive or full providers. If three cannot be assigned, the lead stays pending with a reason.

## Concurrency
Lead creation and allocation run in one transaction holding a Postgres advisory lock, so allocations happen one at a time. Unique(mobile,service_id) blocks duplicates, the assignments primary key blocks repeat assignment, and a check constraint caps usage at 10. Trade-off: throughput is limited by the single lock.

## Webhook security
Signature is verified in constant time. event_id is a primary key, so repeats are ignored. A completed payment cannot reset the quota again.

## Limitations
Email is simulated. Dashboard uses 3 second polling and is public, as the assignment's common testing view.
