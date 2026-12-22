# Agentic Development Framework — Blueprint v0.1

Prepared Dec 21, 2026, following Vikas's design request. Status: draft for his review. Decision recorded Dec 22, 2026: keep the framework stack-agnostic for now — no golden-path stack chosen, nothing scaffolded yet.

## Principle

A deterministic delivery pipeline of specialized agents, not free-form agent chat. Agents communicate only through versioned artifacts in the repo (PRD, epics/stories, UX spec, OpenAPI contract, DB schema, tests). Every artifact is reviewable, diffable, and traceable: requirement → epic → story → contract → code → test.

## The team (8 agents to start)

| Agent | Owns | Key output artifacts | Never does |
|---|---|---|---|
| Orchestrator / Delivery Lead | State, routing, dependencies, retries, cost limits, approval gates | Run state, gate decisions, escalation log | Write product code |
| Product & Requirements | Intake interview, clarifying questions, scope/non-goals, decomposition | PRD, epics, stories, acceptance criteria, traceability map | Assume silently — open questions are logged as approved assumptions or blockers |
| Solution Architect | Stack, bounded contexts, integrations, auth model, NFRs (security, scale, latency, cost) | Architecture doc, ADRs with alternatives considered | Pick tech without a recorded trade-off |
| UX | 2–3 genuinely different options (IA, flows, states, responsive, a11y), then the chosen spec | UX options, design tokens, component inventory, prototype spec | Offer color variants as "options" |
| Frontend | Implements chosen UX against tokens/component spec; API client generated from contract | UI code, visual-regression + a11y test results | Invent endpoints or diverge from tokens |
| API / Backend | Contract-first endpoints, validation, authn/authz, error model, pagination, idempotency | OpenAPI/GraphQL spec (before code), mock server, API code | Code before contract freeze |
| Database / Data | Schema, migrations, indexes, seed data, data-access layer; polyglot justification | Schema + migrations, store-selection ADR per store | Add a store without consistency/backup/migration story |
| QA / Reviewer | Tests from acceptance criteria, PR review, security checks (secrets, authz, deps) | Test suites, review verdicts, defect log | Approve its own code (independent of coders) |

Later splits, only when volume justifies: QA → QA + Security + DevOps/Release; Data → OLTP + Analytics.

## Polyglot persistence rule

Postgres by default (JSONB + pgvector + full-text covers most needs). Add a store only with a written rule:
- Redis — cache, queues, rate limits
- OpenSearch/Elasticsearch — serious search relevance
- Mongo/DynamoDB — document-shaped, high-write, known access patterns
- Warehouse (BigQuery/Snowflake/DuckDB) — analytics, never OLTP queries

Each added store ships with: consistency model, backup/restore, migration tooling, local-dev container, and an exit path. Otherwise polyglot is operational debt.

## Pipeline and human gates

1. **Intake loop** — Product Agent interviews until open questions resolve or are logged as approved assumptions.
2. **Gate 1 — Scope (human):** approve PRD, epics, MVP story cut.
3. **Parallel design** — UX options and architecture options produced concurrently.
4. **Gate 2 — Direction (human):** pick UX option + architecture.
5. **Contracts first** — OpenAPI spec, DB schema/migrations, design tokens, test skeletons frozen for the sprint. This is what lets Frontend, API, and Data build in parallel without drifting.
6. **Build per story** — one branch/PR per story; agents work against the frozen contracts.
7. **Fix loop, capped** — reviewer feedback returns to the owning agent, max 2–3 iterations, then escalate to the human instead of looping.
8. **Release** — staging deploy, E2E + visual tests, release notes, observability checks, rollback plan.

## Agent contract (every agent, no exceptions)

- Input schema and output schema (structured, validated — Pydantic/Zod); invalid output fails fast and retries with the validation error attached.
- Allowed tools, least-privilege (via MCP: GitHub/Azure DevOps, Jira, Figma, DB introspection, browser, docs search).
- Quality checklist the agent must self-verify before handing off.
- Retry limit and cost budget per run; escalation path to Orchestrator → human.
- Sandbox: coding agents run in git worktrees/containers; no agent touches production data or runs destructive migrations without human approval.

## Stack-agnostic design (decided Dec 22, 2026)

Vikas chose to keep the framework stack-agnostic for now. That means the durable core is the contracts, not any runtime:

- **Core (stack-neutral, build first):** artifact schemas (PRD, epic/story, UX spec, OpenAPI, DB schema, test plan) as JSON Schema + markdown; the pipeline state machine (intake → Gate 1 → design → Gate 2 → contracts → build → review → release); agent contracts (inputs, outputs, tools, checklists, budgets); eval harness and golden projects.
- **Adapters (pluggable, build later):** orchestration runtime (LangGraph, Microsoft Agent Framework, Temporal, or plain code), coding harness (Claude Code, Codex, HarnessRouter-style layer), backlog store (repo markdown, GitHub Issues, Azure DevOps, Jira), and per-stack golden-path templates (e.g., Next.js + FastAPI, .NET + React, NestJS + Postgres).
- **Rule:** no core artifact or agent prompt may assume a language, framework, or cloud. Stack specifics live only in adapter templates and ADRs. The first reference adapter still needs to be picked before the vertical slice can be proven — that choice is deferred, not eliminated.
- **Model routing:** strongest reasoning model for Product, Architect, Reviewer; coding-optimized for Frontend/API/Data; cheap model for classification/summarization.

## Evals from day one

Three golden projects: a CRUD app, a checkout flow, a RAG app. Track per run: story completion rate, test pass rate, rework loops per story, cost per story, defects escaping review. No prompt change ships without moving one of these.

## Build order

- **Weeks 1–2 — thin vertical slice:** intake → PRD → stories → UX options → one story coded end-to-end with QA review.
- **Weeks 3–4 — contract-first parallel build** with the capped fix loop and both human gates enforced by the Orchestrator.
- **Then:** Security/DevOps agents, polyglot adapters, long-term project memory, eval dashboard.

## Decisions

- **Decided Dec 22, 2026:** keep the framework stack-agnostic for now; core contracts first, stack adapters later.
- **Decided Dec 22, 2026:** epics and stories live in Jira (backlog system of record; repo keeps code/design artifacts).
- Full Blueprint v1.0 drafted Dec 22, 2026 at `blueprint-full-v1.md` in this folder.

## Open decisions for Vikas

1. First golden project to prove the slice on?
2. First reference adapter/stack to prove the vertical slice (deferred by the stack-agnostic decision, needed before build).
