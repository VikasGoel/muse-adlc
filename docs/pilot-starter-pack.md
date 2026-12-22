# Squad Pilot Starter Pack — CRUD App with Auth

Prepared Dec 22, 2026, to make the pilot start a one-decision step.
Nothing here is scaffolded, connected to Jira, or committed. The pilot
stack is an adapter choice only; the framework core stays stack-agnostic
(per the Dec 22 decision), and the orchestration runtime is still decided
after the pilot.

## Recommended pilot-only reference stack

**TypeScript end to end, deliberately split by agent boundary:**

| Layer | Choice | Why for this pilot |
|---|---|---|
| Frontend | React + Vite + TypeScript | Clean boundary for the Frontend/UX agents; no full-stack framework blurring who owns what |
| API | NestJS + TypeScript | Contract-first friendly; OpenAPI generation; guards map cleanly to the authz matrix |
| Contracts | OpenAPI 3.1 (frozen at Gate 2) + Zod schemas | The artifact the parallel build is tested against |
| Database | Postgres + Prisma migrations | Blueprint default; migrations are reviewable artifacts for the Data agent |
| Auth | Established library (e.g. Auth.js / Lucia-style session auth), Argon2id hashing | The pilot tests authz, ownership, and review quality — not hand-rolled crypto |
| Tests | Vitest (unit/contract) + Playwright (E2E) | Acceptance criteria become executable at contract freeze |
| Squad | Pinned version, Ralph off, no approval bypass | Squad's SDK is TypeScript (`@bradygaster/squad-sdk`), so hooks/guards/audit export need no language bridge |

Why TypeScript for the pilot specifically: one language across frontend,
API, contracts, and Squad hooks removes adapter friction from the
experiment, so the A/B result measures the team model — not toolchain
glue. It says nothing about the enterprise standard.

**Pick a different pilot stack only if the estate demands it:**
- **.NET / Azure estate** → ASP.NET Core API + React frontend + Postgres.
  Bonus: exercises Squad's .NET bridge to Microsoft Agent Framework,
  which is itself runtime-scorecard evidence.
- **Python estate** → FastAPI + React + Postgres, Pydantic contracts.
  Bonus: LangGraph becomes a native runtime candidate to observe.

## Frozen pilot backlog (identical for Run A and Run B)

Jira-shaped; keys are placeholders until a real Jira project exists.
Freeze at Gate 1 — changing stories mid-pilot invalidates the A/B.

### Epic 1 — Identity & access (PILOT-1)
- **PILOT-11 Registration** — email + password, Argon2id, duplicate-email
  rejection without account enumeration, validation errors per contract.
- **PILOT-12 Login / logout** — session cookie (httpOnly, SameSite),
  generic failure message, rate limit after repeated failures.
- **PILOT-13 Password reset** — single-use expiring token, hashed at
  rest, reset invalidates existing sessions.
- **PILOT-14 Roles** — `admin` / `user`; role enforced server-side on
  every endpoint (authz matrix is a frozen contract artifact).

### Epic 2 — Owned CRUD entity (PILOT-2)
Entity: **Task** (title, notes, status, due date) — boring on purpose.
- **PILOT-21 Create / read own tasks** — ownership set from session,
  never from client input.
- **PILOT-22 Update / delete own tasks** — another user's task returns
  404 (not 403: no existence leak).
- **PILOT-23 List with pagination, filter by status, sort by due date**
  — per the API conventions in the frozen contract.
- **PILOT-24 Admin view** — admin can list all tasks read-only; admin
  cannot edit another user's task (tests a non-obvious authz rule).

### Epic 3 — Audit & operability (PILOT-3)
- **PILOT-31 Auth audit log** — register, login success/failure, reset,
  role change; append-only, no passwords/tokens ever logged.
- **PILOT-32 Health + structured logs** — `/health`, request IDs,
  PII-scrubbed log lines.
- **PILOT-33 Release notes + rollback note** — generated from merged
  PRs, human-approved.

Each story ships with acceptance criteria in Given/When/Then form before
Gate 1 closes; QA derives test skeletons from them at contract freeze.
Negative authz cases (cross-user access, role escalation, token reuse)
are mandatory criteria, not optional extras — they are where a regulated
pilot earns or loses trust.

## Contracts frozen at Gate 2 (both runs build against these)

1. `openapi.yaml` — every endpoint, error model, pagination convention.
2. `authz-matrix.md` — role × endpoint × ownership rule.
3. DB schema + first migration (users, sessions, reset tokens, tasks,
   audit log).
4. UX spec for the chosen option: flows, empty/error/loading states,
   design tokens, component inventory.
5. Test skeletons mapped to acceptance criteria (traceability:
   requirement → story → contract → test).

## Scaffold layout (created only on approval)

```
pilot-crud-auth/
  docs/            PRD, ADRs, UX spec, authz matrix, run ledger
  contracts/       openapi.yaml, schemas
  apps/web/        React + Vite frontend
  apps/api/        NestJS API (or chosen pilot stack)
  packages/db/     Prisma schema + migrations
  tests/e2e/       Playwright acceptance suite
  .squad/          Squad team (Run B repo only — never in Run A)
```

Run A and Run B live in **separate repos** sharing only the frozen
inputs (PRD, backlog, contracts), so Squad memory cannot leak into the
baseline.

## Day-1 checklist (once approved)

1. Create the two repos; branch protection, CODEOWNERS, required human
   review; agents cannot approve or merge.
2. Pin Squad version in Run B; Ralph off; sandbox/worktree execution;
   synthetic data only.
3. Stand up the run ledger (story, agent, model, tokens, cost, duration,
   iterations, verdict) before the first story starts — retrofitting it
   loses the cost/audit evidence the runtime decision needs.
4. Freeze backlog + acceptance criteria (Gate 1), then UX/architecture
   options (Gate 2), then contracts — in that order, both runs.

## The one decision this pack needs

Approve the TypeScript pilot stack and scaffold the pilot repos, or
name the .NET/Python variant if that matches the target estate. Either
way it is a pilot adapter, not a framework commitment.
