# Release Notes — Pilot v0.1 (PILOT-33)

Implemented both runs: PILOT-11..14 identity/roles, PILOT-21..24 tasks CRUD,
PILOT-31 audit log (append-only in store, no secrets), PILOT-32 /health +
structured PII-scrubbed logs with request IDs, HTTP layer over frozen contract.
Tests: 11/11 per run.

Known gaps: in-memory store (Postgres wiring pending environment), reset email
is a test seam, frontend not built yet, NestJS adapter not yet wrapped around
handlers (handlers are framework-free against the contract).

Rollback: revert to previous develop commit; no data migration has run against
any shared database, so rollback is code-only.
