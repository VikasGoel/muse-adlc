# ADR-0002 — Temporal as Orchestrator Backbone

Status: accepted Dec 22, 2026 (Vikas). Supersedes the deferred runtime choice.

## Context
The framework needs a deterministic control plane above the agent execution
layer: durable pipeline state, human gates (Gate 1 scope, Gate 2 direction),
audit history exportable to SIEM, crash recovery, cost/iteration caps, and
Jira synchronization — in a highly regulated financial enterprise.
Pilot evidence (docs/pilot-report.md): value concentrated in gates, frozen
artifacts, and traceability; execution layer interchangeable.
Scorecard: Temporal 4.70, Microsoft Agent Framework 4.15, LangGraph 3.45.

## Decision
Temporal is the Orchestrator backbone. One workflow per delivery (feature/
epic), child workflows per story. Activities wrap every external effect:
model calls, coding-agent runs (Squad/Copilot/Claude Code/Codex adapters),
Jira transitions, GitHub PR operations, notifications.
- Human gates = Temporal signals with timeout + escalation; workflow pauses
  durably, no polling, survives deploys.
- Fix loops capped in workflow code (max 3 iterations, then escalate signal).
- Budget caps enforced in workflow state (tokens/cost per story/epic).
- Event history exported to SIEM; run ledger derived from history, not
  hand-maintained.
- Deterministic workflow code; all nondeterminism (LLM, tools) in activities
  with idempotency keys (Jira key + story + attempt).

## Consequences
- New operational dependency: Temporal cluster (self-hosted for data
  residency or Temporal Cloud with VPC/private connectivity — decide in spike).
- Team must learn workflow determinism constraints (no direct I/O/clock/random
  in workflow code; versioning via patches).
- Execution layer stays pluggable; Squad remains a pilot adapter, not the
  control plane. Microsoft Agent Framework remains the fallback if the estate
  standardizes .NET/Azure end-to-end — adapter boundary keeps that switch cheap.
- LangGraph may still be used inside an activity for agent-graph prototyping;
  it is not the process system of record.

## Alternatives rejected
- Microsoft Agent Framework: strong .NET/Azure fit, weaker determinism/audit
  depth as process record.
- LangGraph: strong agent prototyping, weakest durable-gate/audit story.
- Squad/Ralph as control plane: convention-based governance, autonomy modes
  conflict with change control (see squad-evaluation.md).
