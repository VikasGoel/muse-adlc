# ADR-0001 — Pilot-only TypeScript stack

Status: accepted for pilot (Dec 22, 2026). Not a framework commitment.
Decision: React+Vite frontend, NestJS API, Postgres+Prisma, OpenAPI 3.1
contract, Vitest+Playwright. Rationale: clean agent boundaries; Squad SDK
is TypeScript so hooks need no bridge; A/B measures team model, not glue.
Consequences: pilot adapter only; core remains stack-agnostic.
