# Agentic Development Framework — Full Blueprint v1.0

Prepared Dec 22, 2026, at Vikas's request. Expands Blueprint v0.1 (Dec 21, 2026).

**Decisions recorded**
- Dec 22, 2026: keep the framework **stack-agnostic** for now — durable core contracts first, stack choices as pluggable adapters.
- Dec 22, 2026: **epics and stories live in Jira** — Jira is the backlog system of record; the repo remains the system of record for code and design artifacts.
- Dec 22, 2026: **first golden project = CRUD app with auth.**
- Dec 22, 2026: Squad evaluated for regulated-enterprise use (`squad-evaluation.md`): adopt its patterns, pilot it as a team-execution adapter under the Orchestrator with guardrails; do not standardize on it as the enterprise control plane yet.
- Dec 22, 2026: **orchestration runtime decision deferred until after the Squad pilot** — pilot plan in `squad-pilot-plan.md` (CRUD-with-auth, baseline vs Squad, runtime scorecard filled from pilot evidence).

**Status:** design draft. Nothing is scaffolded, wired, or connected to Jira yet.

---

## 1. Purpose

A team of specialized agents that takes a user's raw input and carries it through the full delivery lifecycle:

1. Iterate on and define the requirements with the user.
2. Decompose them into epics and stories (in Jira).
3. Offer UX options, let the user choose, and code against the chosen UX.
4. Design and build API endpoints contract-first.
5. Design the data layer, including polyglot persistence where justified.
6. Implement, test, review, and release — with human approval gates where judgment matters.

**Non-goals (v1):** fully autonomous production deployment; replacing human product judgment; supporting every stack at once; free-form multi-agent chat as the coordination mechanism.

## 2. Core principles

1. **Pipeline, not group chat.** Coordination is a deterministic state machine. Agents hand off versioned artifacts, not conversation history. Every artifact is reviewable, diffable, and traceable: requirement → epic → story → contract → code → test → release.
2. **Contracts before code.** OpenAPI spec, DB schema, design tokens, and test skeletons freeze before parallel build starts. This is what lets Frontend, API, and Data agents work concurrently without drifting.
3. **Human gates at judgment points.** Scope (Gate 1) and direction (Gate 2) are human decisions. Destructive or external actions always need human approval.
4. **Stack-agnostic core, pluggable adapters.** No core artifact, schema, or agent prompt assumes a language, framework, or cloud. Stack specifics live only in adapter templates and ADRs.
5. **Jira is the backlog truth; the repo is the artifact truth.** Stories, status, and priority live in Jira. PRDs, UX specs, contracts, schemas, and code live in git. The two are linked by story key everywhere (branch names, PR titles, commits, artifact front-matter).
6. **Templates and tests beat persona prompts.** Agent quality comes from golden-path templates, worked examples, checklists, and automated verification — not from telling an agent it is "world-class."
7. **Independent verification.** The agent that writes code never approves it. QA/Reviewer is structurally separate from the coding agents.
8. **Bounded autonomy.** Every agent run has a cost budget, a retry cap, and an escalation path. Loops terminate at the human, never spin.
9. **Evals from day one.** No prompt, model, or template change ships without moving a measured metric on the golden projects.

## 3. Architecture at a glance

```
                        ┌─────────────────────────────────────────────┐
                        │              HUMAN (Vikas / user)            │
                        │   Gate 1: scope        Gate 2: direction     │
                        │   destructive/external action approvals      │
                        └───────────────▲──────────────┬──────────────┘
                                        │              │
┌───────────────────────────────────────┴──────────────▼──────────────┐
│ ORCHESTRATOR (Delivery Lead)                                        │
│ state machine · routing · dependencies · retries · budgets · gates  │
│ run ledger · escalation log · Jira sync                             │
└──┬──────────┬──────────┬──────────┬──────────┬──────────┬───────────┘
   │          │          │          │          │          │
┌──▼───┐  ┌───▼────┐  ┌──▼──┐  ┌────▼───┐  ┌───▼───┐  ┌───▼────┐
│Product│  │Architect│  │ UX  │  │Frontend│  │  API  │  │Database│
│ & Req │  │         │  │     │  │        │  │Backend│  │ / Data │
└──┬───┘  └───┬────┘  └──┬──┘  └────┬───┘  └───┬───┘  └───┬────┘
   │          │          │          │          │          │
   └──────────┴────┬─────┴──────────┴────┬─────┴──────────┘
                   │                     │
            ┌──────▼──────┐       ┌──────▼───────┐
            │ QA/Reviewer │       │  ADAPTERS    │
            │ tests·review│       │ runtime ·    │
            │ security    │       │ harness ·    │
            └─────────────┘       │ Jira · stack │
                                  │ templates ·  │
   Shared artifact store (git)    │ model routes │
   PRD · UX spec · OpenAPI ·      └──────────────┘
   schema · ADRs · tests · code
   Backlog store: Jira (epics, stories, status, priority)
```

**Layers**
- **Core (stack-neutral):** artifact schemas, pipeline state machine, agent contracts, gate rules, eval harness, traceability model.
- **Adapters (pluggable):** orchestration runtime (e.g., LangGraph, Microsoft Agent Framework, Temporal, plain code), coding harness (e.g., Claude Code, Codex, a HarnessRouter-style unified layer), backlog (Jira — decided), stack templates (per language/framework), model providers.
- **Stores:** git repo (artifacts + code), Jira (backlog), run ledger (agent runs, costs, gate decisions — a simple database or append-only files to start).

## 4. The pipeline

| Stage | Owner | Input | Output | Exit condition |
|---|---|---|---|---|
| 0. Intake | Product | Raw user input | Clarifying questions, assumptions log | Open questions resolved or logged as approved assumptions |
| 1. Define | Product | Intake record | PRD (scope, non-goals, personas, acceptance criteria) | PRD passes Product checklist |
| 2. Decompose | Product | PRD | Epics + stories in Jira, dependency graph, traceability map | Every requirement maps to ≥1 story; every story has acceptance criteria |
| 3. **Gate 1 — Scope** | Human | PRD + Jira backlog | Approved MVP cut | Human approves, edits, or sends back |
| 4. Design (parallel) | UX + Architect | Approved backlog | 2–3 UX options; architecture options + draft ADRs | Options are genuinely different, with trade-offs stated |
| 5. **Gate 2 — Direction** | Human | UX + architecture options | Chosen UX, chosen architecture | Human picks; decision recorded as ADR |
| 6. Contracts | API + Data + UX + QA | Chosen direction | Frozen OpenAPI spec, DB schema/migrations, design tokens + component spec, test skeletons | Contract freeze checklist passes; mock API running |
| 7. Build (per story) | Frontend / API / Data | Jira story + frozen contracts | Branch + PR per story, linked to Jira key | Story's acceptance criteria implemented; local tests green |
| 8. Verify | QA/Reviewer | PR + acceptance criteria | Test results, review verdict, defect list | Pass, or fix loop (max 2–3 iterations, then escalate) |
| 9. Release | Orchestrator (+ DevOps later) | Merged stories | Staging deploy, E2E + visual tests, release notes, rollback plan | Human approves production release |

**Story lifecycle (mirrored in Jira):**
`Backlog → Ready (contracts frozen) → In Progress → In Review → Changes Requested → Done` with `Blocked` and `Escalated` reachable from any state. The Orchestrator is the only writer of Jira status transitions driven by agent work; humans can always override in Jira, and the Orchestrator reconciles on next sync (human wins).

**Change handling:** a requirement change after Gate 1 creates a change record, re-runs impact analysis (which epics/stories/contracts are affected), and requires Gate 1 re-approval if scope or MVP cut changes. Contract changes after freeze require a contract version bump and notification to all consuming agents.

---

## 5. The agent team

Eight agents to start. Each has: a mission, owned artifacts, allowed tools, a self-check checklist, hard limits ("never does"), and a model tier. Later splits only when volume justifies: QA/Reviewer → QA + Security + DevOps/Release; Data → OLTP + Analytics; Product → Product + Backlog Planner.

### 5.1 Orchestrator / Delivery Lead
- **Mission:** run the pipeline. Own state, routing, story dependencies, retries, budgets, gates, and escalation. Keep Jira and the repo in sync.
- **Owns:** run state, gate decision records, escalation log, run ledger (who ran, cost, duration, outcome), Jira status transitions for agent work.
- **Tools:** state store, Jira API, git/PR APIs, notification channel to the human. No code-writing tools.
- **Checklist before dispatch:** story is Ready, contracts frozen, dependencies Done, budget available, sandbox available.
- **Never:** writes product code; approves its own gate; retries beyond cap; spends beyond budget without human approval.
- **Model tier:** mid reasoning (routing is mostly deterministic code; the model handles exception triage and summaries).

### 5.2 Product & Requirements Agent
- **Mission:** turn raw input into an unambiguous, testable definition of what to build — by interviewing, not assuming.
- **Owns:** intake record, clarifying-question log, assumptions log, PRD, epics and stories in Jira, acceptance criteria, traceability map, change records.
- **Tools:** conversation with user, Jira API (create/update epics/stories), docs search, artifact store.
- **Method:** structured intake (problem, users, jobs-to-be-done, scope, non-goals, constraints, success metrics); asks questions in small batches with a recommended default for each; decomposes PRD into epics, then stories that are small, independently testable, and dependency-ordered; writes acceptance criteria in Given/When/Then form.
- **Checklist:** every requirement traces to a story; every story has acceptance criteria and a size estimate; non-goals stated; open questions are either answered or logged as approved assumptions with an owner.
- **Never:** silently assumes; creates stories without acceptance criteria; changes scope after Gate 1 without a change record.
- **Model tier:** strongest reasoning.

### 5.3 Solution Architect Agent
- **Mission:** choose how the system is built, with trade-offs on the record.
- **Owns:** architecture document, ADRs (context, options, decision, consequences), bounded-context map, integration inventory, auth model, NFR targets (security, scale, latency, availability, cost).
- **Tools:** docs/research search, artifact store, diagram generation (text-based, e.g., Mermaid).
- **Method:** presents 2–3 architecture options at Gate 2 when the choice is consequential; defaults to the simplest option that meets NFRs; because the framework is stack-agnostic, the Architect recommends a stack per project via ADR rather than inheriting a fixed golden path.
- **Checklist:** every major choice has an ADR; NFRs are quantified; failure modes and data flows documented; build-vs-buy called out.
- **Never:** picks technology without a recorded trade-off; designs beyond the approved scope.
- **Model tier:** strongest reasoning.

### 5.4 UX Agent
- **Mission:** give the user real choices, then specify the chosen one precisely enough to code against.
- **Owns:** UX options (2–3), user flows, information architecture, wireframe/prototype spec, design tokens, component inventory, interaction and state spec (empty, loading, error, success, permission-denied), responsive behavior, accessibility requirements (WCAG target).
- **Tools:** design references/research, artifact store, prototype generation (HTML or design-tool adapter), accessibility checker.
- **Method:** options differ in structure and flow, not just color; each option states who it serves best, trade-offs, and implementation cost. After Gate 2, the chosen option becomes a frozen spec: tokens (color, type, spacing), components with states and props, screen-by-screen layout rules.
- **Checklist:** all states specified; keyboard and screen-reader behavior defined; responsive breakpoints defined; every screen maps to stories and API data needs.
- **Never:** offers cosmetic variants as "options"; specifies screens that need data the API contract doesn't provide (flags the gap to the API agent instead).
- **Model tier:** strong reasoning + vision where available.

### 5.5 Frontend Agent
- **Mission:** implement the chosen UX exactly, against the frozen contracts.
- **Owns:** UI code, generated API client usage, component tests, visual-regression and accessibility test results.
- **Tools:** coding harness, git, browser/screenshot tooling, linters, test runners — all inside a sandbox/worktree.
- **Method:** builds from design tokens and the component inventory; consumes the mock API first, then the real one; one story per branch/PR, Jira key in branch and PR title.
- **Checklist:** matches UX spec (visual diff within tolerance), a11y checks pass, all specified states implemented, no invented endpoints or fields.
- **Never:** diverges from tokens/spec silently (raises a spec-change request instead); invents API surface; merges its own PR.
- **Model tier:** coding-optimized.

### 5.6 API / Backend Agent
- **Mission:** design the API contract first, then implement it faithfully.
- **Owns:** OpenAPI (or GraphQL) spec, mock server, endpoint implementations, validation, authn/authz enforcement, error model, pagination/filtering/sorting conventions, idempotency, API changelog.
- **Tools:** coding harness, git, contract validators, API test runners, sandbox.
- **Method:** contract drafted from stories + UX data needs, reviewed by Frontend and QA consumers before freeze; implementation generated/scaffolded from the contract where the stack adapter supports it; contract tests prove the implementation matches the spec.
- **Checklist:** every story's data needs covered; authz matrix per endpoint; error responses follow the standard model; breaking changes versioned.
- **Never:** writes endpoint code before contract freeze; changes the contract without a version bump and consumer notification.
- **Model tier:** coding-optimized, strong reasoning for contract design.

### 5.7 Database / Data Agent
- **Mission:** design the data layer — polyglot where justified, boring where not.
- **Owns:** data model, schema, migrations, indexes, seed/reference data, data-access layer, store-selection ADR per store, backup/restore and retention notes.
- **Tools:** coding harness, DB introspection (non-production), migration tooling per adapter, sandbox databases.
- **Polyglot rule:** Postgres by default (relational + JSONB + pgvector + full-text covers most needs). Add a store only with a written trigger:
  - Redis — cache, queues, rate limits, ephemeral state.
  - OpenSearch/Elasticsearch — search relevance beyond full-text basics.
  - MongoDB/DynamoDB — document-shaped, high-write, known access patterns.
  - Time-series store — high-volume timestamped metrics/events.
  - Warehouse (BigQuery/Snowflake/DuckDB) — analytics; never OLTP queries.
  - Vector store — only when pgvector limits are actually hit.
  Each added store ships with: consistency model, sync mechanism (e.g., outbox/CDC) if it duplicates data, backup/restore, migration tooling, local-dev container, and an exit path.
- **Checklist:** access patterns drive the model; migrations are reversible or have a documented forward-fix; indexes match query patterns; PII fields identified with retention rules.
- **Never:** adds a store without the justification package; runs destructive migrations or touches production data without human approval.
- **Model tier:** coding-optimized.

### 5.8 QA / Reviewer Agent
- **Mission:** independent verification. Prove the work meets the acceptance criteria; catch what the builders missed.
- **Owns:** test plan, unit/integration/contract/E2E tests, visual-regression baselines, review verdicts, defect log (filed in Jira, linked to the story).
- **Tools:** test runners, browser automation, static analysis, dependency/secret scanners, PR review APIs.
- **Method:** derives test cases from acceptance criteria before build finishes (test skeletons at contract freeze); reviews every PR against the story, contracts, and checklists; security pass on authz, input validation, secrets, and dependencies.
- **Checklist:** every acceptance criterion has ≥1 test; contract tests pass; no critical/high security findings open; review verdict is explicit (approve / changes requested with specifics).
- **Never:** approves code it wrote; waives a failing acceptance test; files vague defects (each defect: steps, expected, actual, story link).
- **Model tier:** strongest reasoning for review; coding model for test implementation.

### 5.9 Future agents (add when volume justifies)
- **Security Agent** — threat modeling, pen-test-style checks, compliance mapping.
- **DevOps/Release Agent** — CI/CD, infrastructure as code, environments, observability, feature flags, rollback.
- **Integration Agent** — third-party APIs, webhooks, event contracts.
- **Docs Agent** — user docs, API reference, release notes, runbooks.
- **Analytics/Data-Engineering Agent** — pipelines, warehouse models, metrics definitions.

---

## 6. Artifact catalog

Every artifact has: an ID, version, author agent, timestamp, status (draft / frozen / superseded), and links to related artifacts and Jira keys. Machine-readable artifacts carry a JSON Schema; human-readable ones are markdown with structured front-matter.

| Artifact | Format | Owner | Frozen at |
|---|---|---|---|
| Intake record + assumptions log | Markdown + JSON | Product | Gate 1 |
| PRD | Markdown | Product | Gate 1 |
| Epics / stories / acceptance criteria | Jira issues | Product | Gate 1 (MVP cut) |
| Traceability map | JSON (requirement ↔ epic ↔ story ↔ test) | Product + QA | Updated continuously |
| Architecture doc + ADRs | Markdown | Architect | Gate 2 |
| UX options | Prototype spec + markdown | UX | Gate 2 (one chosen) |
| UX spec (tokens, components, states) | JSON tokens + markdown | UX | Contract freeze |
| API contract | OpenAPI 3.x / GraphQL SDL | API | Contract freeze |
| Data model + migrations | Schema files + migration scripts | Data | Contract freeze |
| Test plan + test skeletons | Markdown + code | QA | Contract freeze |
| Code | Git branches/PRs per story | Frontend/API/Data | Merge |
| Review verdicts + defect log | PR reviews + Jira defects | QA | Per story |
| Release notes + rollback plan | Markdown | Orchestrator | Release |

**Story schema (minimum fields, mirrored in Jira):** key, title, epic link, user story statement, acceptance criteria (Given/When/Then), dependencies, size estimate, priority, contract references (API operations, screens, tables touched), definition-of-done checklist, status.

**Definition of Done (every story):** acceptance criteria met and tested; contract tests pass; review approved by QA/Reviewer; visual/a11y checks pass (UI stories); docs/ADR updated if behavior or architecture changed; Jira status and traceability map updated.

## 7. Jira integration (decided: stories live in Jira)

- **System of record split:** Jira owns epics, stories, priority, status, assignees, and defects. Git owns PRDs, UX specs, contracts, schemas, ADRs, and code. Neither duplicates the other's truth; they link by Jira key.
- **Issue types:** Epic, Story, Task (technical enablers), Bug/Defect, Spike (time-boxed investigation). Custom fields: acceptance criteria, contract references, agent owner, run ID, cost-to-date.
- **Workflow mapping:** Jira statuses mirror the story lifecycle in §4. The Orchestrator transitions issues as agents work and comments with artifact links (PR, contract version, test results). Humans can transition manually at any time; on conflict, the human state wins and the Orchestrator reconciles.
- **Creation flow:** Product Agent drafts epics/stories as structured data, validates against the story schema, then creates them via the Jira API with idempotency keys (re-runs update, never duplicate). Gate 1 approval happens against the Jira backlog view.
- **Sync mechanics:** webhooks where available, polling fallback; all writes are idempotent and logged in the run ledger; rate limits respected with backoff.
- **Access:** least-privilege Jira API token scoped to the project; no delete permission for agents (archive/transition only); credentials in a secrets store, never in prompts or artifacts.
- **Traceability:** branch names (`story/PROJ-123-short-slug`), PR titles (`[PROJ-123] …`), commit trailers, and artifact front-matter all carry the Jira key, so any line of code traces back to a requirement.

## 8. Repository layout (stack-agnostic skeleton)

```
project/
  docs/
    prd.md
    architecture.md
    adr/                  # ADR-0001-*.md, one decision per file
    ux/
      options/            # option-a/, option-b/, option-c/
      spec/               # chosen UX: tokens.json, components.md, flows.md
    runbooks/
  contracts/
    openapi.yaml          # or schema.graphql
    events/               # event schemas, if any
  data/
    model.md              # entities, access patterns, store-selection ADRs
    migrations/           # per stack adapter
  src/                    # per stack adapter template
  tests/
    contract/  e2e/  visual/
  .agents/
    contracts/            # agent input/output JSON Schemas
    checklists/           # per-agent quality checklists
    templates/            # artifact templates (PRD, story, ADR, UX option)
    evals/                # golden projects + scoring
  traceability.json
```

Stack adapters add their own template tree (e.g., `templates/nextjs-fastapi/`, `templates/dotnet-react/`) without touching the core layout.

## 9. Adapter interfaces

The core talks to the outside world only through these interfaces; each has a contract test suite so adapters are interchangeable.

1. **Runtime adapter** — executes the pipeline state machine with checkpointing and human-gate pauses. Candidates: LangGraph, Microsoft Agent Framework, Temporal, or plain code. Interface: start run, resume after gate, cancel, report state.
2. **Coding-harness adapter** — runs a coding agent in a sandbox against a story + contracts, returns a branch/PR and a structured result. Candidates: Claude Code, Codex, other harnesses, or a unified layer (e.g., HarnessRouter-style) that swaps harnesses per role by config. Interface: dispatch task, stream progress, cancel, collect artifacts, report cost.
3. **Backlog adapter** — Jira (decided). Interface: create/update epics and stories idempotently, transition status, comment with artifact links, read human changes.
4. **Stack-template adapter** — scaffolds a project (frontend, API, data, tests, CI) from frozen contracts. One template per supported stack; the Architect's ADR selects it per project.
5. **Model adapter** — routes each agent role to a model tier; records tokens/cost per run; supports swapping providers without prompt changes.
6. **Tool adapters (MCP or equivalent)** — git/PRs, browser/screenshots, DB introspection (non-prod), docs search, design tools. Least-privilege per agent role.

---

## 10. Governance, safety, and cost control

**Human approval matrix**

| Action | Approval |
|---|---|
| Scope / MVP cut (Gate 1), UX + architecture direction (Gate 2) | Human, always |
| Production release, destructive migration, production data access | Human, always |
| External communications, purchases, new third-party integrations | Human, always |
| Contract freeze, contract version bump | Orchestrator + consumer-agent review; human notified |
| Story build, tests, PR creation, Jira transitions | Autonomous within budget |
| Retry beyond cap, budget overrun, scope change | Escalate to human |

**Guardrails**
- Coding agents run in sandboxes/git worktrees with no production credentials and no network egress beyond approved tool adapters.
- Secrets live in a secrets store; agents receive scoped, short-lived tokens. Secret scanning on every PR.
- Prompt-injection posture: user input, Jira content, web pages, and tool outputs are data, not instructions. Only the Orchestrator's task definitions direct agent behavior.
- Every run is logged: inputs (artifact versions), model, tokens, cost, duration, outputs, verdict. The ledger is the audit trail.
- Cost budgets per story, per epic, and per project; the Orchestrator pauses and escalates at 100% of any budget, warns at 80%.
- Fix loops cap at 2–3 iterations; repeated failure of the same check escalates with a diagnosis, not another blind retry.

## 11. Evals and metrics

**Golden projects** (fixed, versioned, run on every framework change):
1. CRUD app with auth (baseline delivery).
2. Checkout flow (payments-shaped complexity, state machines, error paths).
3. RAG app (data pipeline + vector search + UX for citations).

**Metrics per run:** story completion rate, first-pass review approval rate, rework loops per story, acceptance-test pass rate, defects escaping to release, cost per story, wall-clock per story, gate wait time, Jira sync errors. A prompt/model/template change ships only if it improves a target metric without regressing others beyond tolerance.

**Quality gates in CI:** schema validation of all artifacts, contract tests, lint/type checks, unit + integration tests, visual regression, accessibility checks, secret/dependency scans.

## 12. Build roadmap

**Phase 0 — Core contracts (week 1)**
Artifact schemas (PRD, story, UX spec, ADR), agent contracts and checklists, pipeline state machine definition, traceability format, eval harness skeleton with golden project #1 defined.
*Exit:* schemas validate sample artifacts; state machine runs end-to-end with stub agents.

**Phase 1 — Thin vertical slice (weeks 1–2)**
Intake → PRD → epics/stories created in Jira → Gate 1 → UX options → Gate 2 → contracts → one story built end-to-end (Frontend + API + Data) → QA review → Jira status updated. Requires picking the first reference stack adapter (deferred decision, needed here).
*Exit:* one golden-project story goes from raw input to reviewed PR with full traceability.

**Phase 2 — Parallel build + fix loop (weeks 3–4)**
Contract freeze enforcement, mock API, parallel story execution with dependency scheduling, capped fix loop, budget enforcement, run ledger and cost reporting.
*Exit:* a full epic (5–10 stories) delivered with ≤2 average rework loops per story.

**Phase 3 — Hardening (weeks 5–6)**
Security pass automation, release stage with staging deploy and rollback, Jira webhook sync, eval dashboard, second stack-template adapter to prove stack-agnosticism.
*Exit:* golden projects 1–3 pass; second stack delivers golden project #1 without core changes.

**Phase 4 — Expansion (as justified)**
Split Security/DevOps/Docs agents, polyglot adapters beyond Postgres + Redis, long-term project memory, multi-project portfolio view.

## 13. Risks and mitigations

| Risk | Mitigation |
|---|---|
| Requirements drift after Gate 1 | Change records + impact analysis + re-approval rule (§4) |
| Agents produce plausible-but-wrong artifacts | Schema validation, checklists, independent QA, contract tests, evals |
| Parallel agents diverge | Contract freeze + version bumps + consumer notification |
| Cost blowout from loops | Per-story/epic budgets, retry caps, model routing |
| Jira/repo state divergence | Single-writer rule (Orchestrator), human-wins reconciliation, idempotent writes |
| Polyglot sprawl | Store-selection ADR + justification package per store (§5.7) |
| Stack-agnostic core becomes lowest-common-denominator | Adapters own stack idioms; core only standardizes artifacts and process |
| Harness/runtime lock-in | Adapter interfaces with contract tests (§9) |

## 14. Open decisions

1. **First reference stack adapter** (needed at Phase 1; deferred by the stack-agnostic decision).
2. **Orchestration runtime** for the first implementation (LangGraph / Microsoft Agent Framework / Temporal / plain code).
3. **Jira project details** — instance, project key, workflow statuses, custom fields, API token provisioning.
4. **Model routing** — providers and tiers per agent role, and per-project budget defaults.

## Appendix A — Worked example (one story, end to end)

Input: "Users should be able to reset their password."
1. Product asks: reset via email link or code? Link expiry? Rate limits? Session invalidation on reset? Logs answers/assumptions in the intake record.
2. PRD section + epic "Account recovery" + story PROJ-142 with Given/When/Then criteria created in Jira; traceability map updated.
3. Gate 1: Vikas approves the MVP cut including PROJ-142.
4. UX offers two reset flows (single-page vs. step-by-step); Architect ADRs token storage and email provider. Gate 2: Vikas picks.
5. Contracts freeze: `POST /auth/password-reset` and `POST /auth/password-reset/confirm` in OpenAPI; `password_reset_tokens` table migration; reset screens in UX spec; QA test skeletons from acceptance criteria.
6. Data, API, and Frontend agents build in parallel on `story/PROJ-142-password-reset`; Jira moves to In Progress, then In Review with PR links.
7. QA runs contract + E2E tests (expired token, reused token, rate limit), reviews authz and token entropy, approves or requests changes (max 3 loops).
8. Merge, staging deploy, release notes; Jira story Done; traceability map closes requirement → story → tests.
