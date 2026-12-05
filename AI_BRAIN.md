# Rally Court API AI Brain

## Reservation lifecycle policy

- `GlobalSetting` owns the customer edit/cancel cutoff and cancellation deduction percentage.
- Customer edits require an unconsumed reservation before cutoff and preserve duration to avoid changing settled payment obligations.
- Cancellation is serializable: pending payments are cancelled, unreleased committed stock is restored, the deduction is recorded, and the remainder enters the immutable account-credit ledger.
- Reservation create/update/cancel templates and one-day/two-hour reminder templates live exclusively in the API.

## Ownership

This repository contains the Express/Prisma backend and PostgreSQL schema. The React client lives in `ronald-amancio/rally-court-web`.

## Invariants

- PostgreSQL is authoritative; Redis is optional infrastructure only.
- Money is stored as integer minor units.
- The server owns pricing, discounts, roles, payments, reservation conflicts, inventory, credits, refunds, and loyalty points.
- Financial and inventory mutations require transactions and auditability.
- Brevo templates and delivery remain backend-owned.
- Production uses Render; the database uses Neon PostgreSQL.

## Deployment contract

- Render provides `PORT`; bind it to `0.0.0.0`.
- `WEB_ORIGIN` must exactly match the Vercel production origin.
- Prefer `BREVO_API_KEY` over SMTP on Render free tier.
- Never commit environment secrets.

