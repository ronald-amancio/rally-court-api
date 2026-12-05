# Project Status

## December 5, 2026 - Reservation lifecycle API

- Added protected edit and cancel endpoints with ownership, cutoff, conflict, closure, and lifecycle checks.
- Added configurable cancellation deductions and transactional customer credit.
- Added reusable event email templates and idempotent reminder timestamps with a 15-minute scan.

## December 3, 2026

- Extracted the Express/Prisma backend from the Rally Court monorepo.
- Added Render Blueprint configuration and Render `PORT` support.
- Documented Neon PostgreSQL and Brevo HTTPS API production configuration.
- Preserved the existing reservation, POS, inventory, reporting, account-credit, holiday, and loyalty workflows.

