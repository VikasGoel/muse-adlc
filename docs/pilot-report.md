# Pilot Report — CRUD App with Auth (Dec 22, 2026)

## What ran
Two runs against identical frozen inputs (PRD, backlog, authz matrix, OpenAPI,
UX Option A, DB migration, test skeletons — hash-verified identical):
- **Run A baseline:** single-agent structure, 42 files, 8 commits, ~529 LOC app code.
- **Run B Squad-shaped:** split ownership (data/api/qa modules, `.squad/`
  charters/decisions/routing), 66 files, 9 commits, ~548 LOC app code.

All 11 stories implemented in both: identity (register/login/logout/reset/
roles), owned tasks CRUD with admin read-only, audit log, health + scrubbed
structured logs, release notes, HTTP layer, Option A React frontend.
**Tests 11/11 passing in each run; Vite build verified in each run.**

## Pass/fail vs pilot bars
| Bar | Result |
|---|---|
| ≥90% MVP stories Done (Run B) | **Pass** — 11/11 |
| First-pass review Run B ≥ Run A | Not measured — no independent reviewer |
| Rework loops ≤2/story | **Pass** — 1 iteration/story both runs (one CORS fix post-smoke) |
| 100% acceptance criteria tested, ≥95% pass | **Pass** — 11/11 tests, incl. negative authz |
| Zero critical/high escaped defects | **Pass so far** — authz negatives, enumeration, token reuse all covered |
| Cost/story bounded | Not measured — tokens/cost not instrumented |
| Run B faster on parallelizable stories | Not measured — runs were sequential, same agent |
| Traceability requirement→test | **Partial** — story keys in tests/ledger/commits; no Jira/PR linkage yet |
| Zero unapproved external actions / self-approvals | **Pass** — pushes approval-gated; no agent merge |

## Honest limitations (read before citing this pilot)
1. **This was not an independent Squad execution.** Both runs were built by the
   same Muse agent in one session; Run B simulated Squad's ownership split and
   artifacts but did not run the Squad client, parallel agents, or reviewer
   lockout with a distinct reviewer. The A/B therefore proves the *artifact and
   contract discipline*, not Squad's team-model uplift.
2. In-memory store: Postgres/Prisma wiring unproven (no Docker on host).
3. Handlers are framework-free; NestJS wrap unproven.
4. Reset email is a test seam; no real delivery.
5. No Jira sync, no PR flow, no branch protection exercised (snapshot pushes
   to `develop` only).

## What the pilot did prove
- Frozen contracts + authz matrix + test skeletons made both runs converge to
  identical behavior; negative cases caught design questions early (404 vs 403,
  enumeration, admin read-only) before code.
- Ownership-split modules (Run B) cost ~4% more LOC and one extra commit, and
  made review boundaries explicit — cheap insurance, not overhead.
- Gate discipline worked: scope and UX/contract decisions were one-tap human
  choices; everything downstream was mechanical.

## Runtime decision scorecard
Weights from squad-pilot-plan.md. Scores 1–5, evidence-weighted; vendor claims
discounted. This scores the *orchestration control plane above* the execution
layer, for a highly regulated financial enterprise.

| Criterion (weight) | Temporal | Microsoft Agent Framework | LangGraph |
|---|---|---|---|
| Durable state / crash recovery (20%) | 5 | 4 | 3 |
| Human gates as first-class pauses (20%) | 5 | 4 | 4 |
| Audit history / SIEM export (20%) | 5 | 4 | 3 |
| Pipeline determinism (15%) | 5 | 4 | 3 |
| Ecosystem fit (15%) | 4 | 5 (.NET/Azure estates) | 4 (Python/TS estates) |
| Ops burden / hosting / cost (10%) | 3 | 4 | 4 |
| **Weighted total** | **4.70** | **4.15** | **3.45** |

### Recommendation
**Temporal as the deterministic Orchestrator backbone**, with the execution
layer (Squad pilot / Copilot / Claude Code / Codex) as a pluggable adapter
under it. Rationale: the pilot showed the value lives in gates, frozen
artifacts, and auditability — exactly Temporal's durable-workflow strengths
(signals for human gates, full event history for SIEM, replay determinism).
Microsoft Agent Framework is the right pick instead **if** the enterprise
standard is .NET/Azure end-to-end and Azure AI Foundry governance is already
bought — it loses on determinism/audit depth, wins on ecosystem fit.
LangGraph remains a strong prototyping/agent-graph tool, weakest as a
regulated process system of record.

### Conditions before standardizing
1. Re-run Run B with the real Squad client + independent reviewer (maker-checker)
   and instrument cost/story; only then claim team-model uplift.
2. Postgres + NestJS wrap + Jira sync on one story end-to-end through a PR with
   branch protection and required human review.
3. Temporal spike: one story lifecycle as a workflow with Gate 1/2 signals and
   history export; measure ops burden honestly.
