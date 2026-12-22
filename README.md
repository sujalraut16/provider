# Prowider mini lead distribution (Next.js + PostgreSQL)

Live demo: https://provider-chi-livid.vercel.app
Repository: https://github.com/sujalraut16/provider

Pages: `/request-service`, `/dashboard`, `/test-tools` (needs the admin key).

## Setup
Requires Node.js 20.9 or later.
1. Create a PostgreSQL database (e.g. Neon).
2. Copy `.env.example` to `.env` and fill in:
   - `DATABASE_URL`: PostgreSQL connection string
   - `WEBHOOK_SECRET`: long random string used to sign webhooks
   - `ADMIN_KEY`: long random string that protects the test tools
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
| Table | Stores |
|---|---|
| services, providers, provider_services | The 3 services, 8 providers, quota use and who offers what |
| rules | Mandatory providers, rotation pool and last pick per service |
| leads | Enquiries, unique on (mobile, service_id), with status and pending reason |
| assignments | Lead to provider, unique per pair, with notification status |
| payments | Subscription payments: pending, success or failed |
| payment_events | Webhook history, one row per event_id |

Quota usage counts per calendar month (Asia/Kolkata).

## Allocation
Mandatory providers come first. Remaining slots rotate through the pool, starting after the last pick (stored in `rules`), skipping inactive or full providers. If three cannot be assigned, the lead stays pending with a reason.

## Concurrency
Lead creation and allocation run in one transaction holding a Postgres advisory lock, so allocations happen one at a time. Unique(mobile,service_id) blocks duplicates, the assignments primary key blocks repeat assignment, and a check constraint caps usage at 10. Trade-off: throughput is limited by the single lock.

## Webhook security
Signature is verified in constant time. event_id is a primary key, so repeats are ignored. A completed payment cannot reset the quota again.

## Failed notifications
The lead and assignments are committed before notification. A failure is recorded on the assignment. "Retry failed" resends unsent notifications without creating new assignments, and also retries pending allocations.

## How to test
Open `/test-tools`, enter the admin key, then use the buttons to generate 1, 10 or 20 leads, simulate payments, duplicate and invalid webhooks, view quotas, pending leads, payment history and failed notifications, and retry.

## Limitations
Email is simulated. Dashboard uses 3 second polling and is public, as the assignment's common testing view.
