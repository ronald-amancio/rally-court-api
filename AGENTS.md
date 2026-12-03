# AGENTS.md

This repository owns the Rally Court Express/Prisma backend.

- PostgreSQL is authoritative; money uses integer minor units.
- Use transactions for reservation, financial, sales, inventory, credit, and loyalty writes.
- Never commit database, Brevo, payment-provider, or session credentials.
- Keep browser APIs under `/api/v1` and enforce authorization in the API.
- Run `npm run typecheck`, `npm test`, and `npm run build` before publishing.
- Update `CHANGELOG.md`, `PROJECT_STATUS.md`, and `AI_BRAIN.md` after material changes.

