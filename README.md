# muse-adlc — Agentic Development Lifecycle Framework

A team of agents that takes user input, iterates on requirements, creates
epics/stories (Jira), and develops from them — UX, API, and polyglot database
agents included. Deterministic pipeline, versioned artifacts, two human gates.

## Layout
- `docs/` — Blueprint v0.1 + v1.0, Squad evaluation, pilot plan, starter pack,
  HarnessRouter addendum
- `pilot/` — CRUD-with-auth golden project: Run A single-agent baseline,
  Run B Squad team, Gate 2 pack (UX Option A + contracts frozen v1.0)

## Decisions (Dec 22, 2026)
Stack-agnostic core; epics/stories in Jira; CRUD-with-auth golden project;
Squad piloted as execution adapter under the Orchestrator; orchestration
runtime (Temporal vs Microsoft Agent Framework vs LangGraph) decided after
pilot evidence. TypeScript is the pilot-only adapter stack.
