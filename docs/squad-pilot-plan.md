# Squad Pilot Plan — CRUD App with Auth

Prepared Dec 22, 2026. Decision recorded Dec 22, 2026: **decide the orchestration runtime after the Squad pilot**, using pilot evidence rather than vendor claims.

## Purpose

Prove (or disprove) two things on one small, realistic project:
1. Squad as the team-execution layer improves delivery versus a single-agent baseline, under regulated-enterprise guardrails.
2. What the control plane above it must provide — which is the evidence that decides Temporal vs. Microsoft Agent Framework vs. LangGraph.

## Scope

**Golden project:** CRUD app with auth — registration, login/logout, password reset, role-based access (admin/user), one CRUD entity with ownership rules, audit log of auth events. Deliberately auth-heavy: it exercises UX options, API contract, DB schema, authz matrix, and security review — the regulated-relevant surfaces.

**In scope:** intake → PRD → epics/stories (Jira-shaped, even if Jira itself is stubbed for the pilot) → Gate 1 → UX options + architecture ADR → Gate 2 → contract freeze (OpenAPI, schema, tokens, test skeletons) → parallel build by Squad team → independent QA review → staging deploy + release notes.

**Out of scope:** production data, real customer PII, production deployment, Ralph autonomous mode, approval bypasses (`--yolo`), multi-project rollout.

## Pilot design

**Two runs, same input, same acceptance criteria:**
- **Run A (baseline):** single coding agent (Copilot or Claude Code) with the same PRD/contracts, human review as usual.
- **Run B (Squad):** Squad team (Lead, Frontend, Backend/API, Data, Tester/QA, Scribe) under the guardrails below, coordinated against the same frozen contracts.

Both runs use the same reference stack for the pilot only (stack choice for the pilot does not commit the framework — it is an adapter). Record everything in a run ledger: story, agent, model, tokens, cost, duration, iterations, verdicts.

**Guardrails (from squad-evaluation.md §5)**
1. Pin Squad version; install from internal mirror; upgrades via reviewed PR.
2. Ralph OFF; no `--yolo`; human approval for actions outside the sandbox.
3. Sandbox/worktree execution; synthetic data only; scoped short-lived tokens per role.
4. Branch protection + required human review + CODEOWNERS; agents cannot approve/merge; reviewer lockout ON.
5. `.squad/` memory/decisions changes reviewed like code; external content treated as data.
6. SDK hooks: file-write guards, PII scrubbing, tool-call audit export to run ledger.
7. Jira keys on branches/PRs/commits/artifacts even if Jira sync is stubbed.

## Timeline (2 weeks, part-time friendly)

- **Days 1–2 — Setup:** repo, guardrails, Squad init with our 8-role charters adapted to Squad team, artifact templates, run ledger, baseline run kickoff.
- **Days 3–4 — Front half:** intake/PRD/epics/stories, Gate 1, UX options, architecture ADR, Gate 2, contract freeze. (Same artifacts feed both runs.)
- **Days 5–8 — Build:** Run A and Run B in parallel on separate branches/repos; daily ledger review; fix loops capped at 3.
- **Days 9–10 — Verify & decide:** QA/security review, metrics comparison, runtime decision workshop using the scorecard below, pilot report + ADR.

## Metrics and pass/fail

| Metric | Source | Pilot success bar |
|---|---|---|
| Story completion rate | Jira-shaped backlog | ≥90% of MVP stories Done in Run B |
| First-pass review approval | PR reviews | Run B ≥ Run A |
| Rework loops per story | Ledger | Run B average ≤2 and ≤ Run A |
| Acceptance-test pass rate | QA suite | 100% of acceptance criteria tested; ≥95% passing at merge |
| Defects escaping review | QA/security findings post-merge | Zero critical/high (authz, secrets, injection) |
| Cost per story | Ledger | Measured and bounded; Run B premium justified by quality/speed or rejected |
| Wall-clock per story | Ledger | Run B faster than Run A on parallelizable stories |
| Audit completeness | Ledger vs. git/Jira trail | Every merge traces requirement → story → contract → PR → test → approver |
| Guardrail violations | Hooks/CI | Zero unapproved external/destructive actions; zero agent self-approvals |

Failing the security/audit bars fails the pilot regardless of speed.

## Runtime decision scorecard (filled from pilot evidence)

Score each candidate 1–5 per criterion, weighted; evidence column must cite a pilot observation, not marketing.

| Criterion (weight) | Temporal | Microsoft Agent Framework | LangGraph | Pilot evidence to collect |
|---|---|---|---|---|
| Durable state / crash recovery (20%) | | | | Did runs lose state? Restart/replay needs? |
| Human gates as first-class pauses (20%) | | | | Gate wait handling, approval record quality |
| Audit history / SIEM export (20%) | | | | Ledger gaps Squad left that runtime must fill |
| Determinism of pipeline (15%) | | | | Routing variance observed; where determinism mattered |
| Ecosystem fit (Azure/.NET vs Python/TS) (15%) | | | | Team skills, existing estate, Squad .NET bridge value |
| Ops burden / hosting / cost (10%) | | | | Self-host vs managed, observability needs |

**Decision rule:** highest weighted score wins; tie-breaker is audit/gate criteria. Record as ADR with pilot evidence attached. If Squad fails the pilot, the runtime decision still proceeds — the execution layer becomes Copilot coding agent / Claude Code / Codex under the same scorecard.

## Risks

- Pilot stack choice accidentally becomes the de facto standard → label it "pilot adapter" in every artifact; framework core stays stack-agnostic.
- Squad version churn mid-pilot → pin; no upgrades during the 2 weeks.
- Baseline run contaminated by Squad artifacts (decisions.md leakage) → separate repos; shared inputs limited to PRD/contracts.
- Metrics gaming (smaller stories in one run) → identical backlog and acceptance criteria for both runs, frozen at Gate 1.

## Deliverables

1. Pilot report: metrics table (A vs B), guardrail/audit findings, cost analysis.
2. Runtime ADR: Temporal vs Microsoft Agent Framework vs LangGraph, scored from evidence.
3. Updated Blueprint: Squad adapter contract (or its replacement) and control-plane requirements.
4. Go/no-go recommendation for a second pilot (checkout flow) or enterprise rollout planning.
