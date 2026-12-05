# Rally Court API

## Reservation lifecycle

Reservation changes and cancellations are server-authoritative. Customers may act before the configured cutoff (60 minutes by default). Cancellation retains the reservation record, deducts the configured percentage (5% by default), and credits the remainder of successful payments to the customer account. Reusable backend templates send create/update/cancel emails and reminder scans run every 15 minutes.

After pulling this database-model update, run:

```bash
npm install
npm run prisma:generate
npx prisma db push
```

Standalone Node.js/Express + TypeScript API with Prisma and PostgreSQL.

## Database

The application uses PostgreSQL. For the free production deployment, create a Neon PostgreSQL project and place its pooled connection string in Render's `DATABASE_URL` environment variable.

## Local development

1. Copy `.env.example` to `.env` and configure PostgreSQL.
2. Run `npm install`.
3. Run `npm run prisma:push`.
4. Start with `npm run dev`.

## Render deployment

1. Create a Render Blueprint from this repository; `render.yaml` defines the service.
2. Set `WEB_ORIGIN` to the exact Vercel URL, for example `https://rally-court-web.vercel.app`.
3. Set `DATABASE_URL` to the Neon pooled PostgreSQL URL.
4. Set `BREVO_API_KEY` and a verified `EMAIL_FROM`. Leave Brevo SMTP credentials blank on Render free tier.
5. Keep `PAYMENT_MODE=demo` until live provider keys and signed webhook handling are configured.

During development, the build runs `prisma db push` because the current project has no committed migration history. Replace this with `prisma migrate deploy` after creating and reviewing a baseline migration.

Render injects `PORT`; the service binds it on `0.0.0.0`. The health endpoint is `/api/v1/health`.

