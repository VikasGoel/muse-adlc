# Temporal Spike Plan (1 week, part-time friendly)

Goal: prove one story lifecycle end-to-end as a Temporal workflow with human
gates and audit export, and measure real ops burden before standardizing.

## Scope
- Local Temporal dev server (or docker-compose) + TypeScript SDK worker.
- `DeliveryWorkflow`: intake → Gate 1 signal → parallel design activities →
  Gate 2 signal → contract freeze activity → per-story child workflows →
  QA activity → release activity.
- `StoryWorkflow`: build activity (stub agent first, then real adapter),
  review activity, fix loop capped at 3, budget cap check, Jira transition
  activity (stubbed with idempotency key), PR activity (stubbed).
- Signals: `approveGate1`, `approveGate2`, `escalate`, `cancel`.
- Queries: `status`, `budgetSpent`, `currentGate`.
- History export: script dumping workflow history to JSONL shaped for SIEM.

## Day plan
1. Dev server + worker skeleton; hello workflow with one signal gate.
2. Story child workflow + fix-loop cap + budget state; kill worker mid-run,
   prove resume with no duplicate activity effects (idempotency keys).
3. Gate timeouts/escalation; cancel path; query endpoints.
4. History → JSONL export; map fields to audit requirements (who/what/when/
   story/approver). Compare against run-ledger columns.
5. Real adapter: one activity invoking a coding agent on PILOT-11 in a
   worktree; record tokens/cost/duration into workflow state.
6. Ops notes: hosting options (self-host vs Cloud), namespace/RBAC, retention,
   versioning/patching drill (deploy changed workflow mid-flight).
7. Spike report: pass/fail vs criteria, ops burden estimate, go/no-go.

## Pass criteria
- Worker kill/restart mid-story: resumes, zero duplicate Jira/PR effects.
- Gate pause survives deploy; approval signal recorded with approver identity.
- Fix loop stops at 3 and escalates; budget cap blocks further agent calls.
- History export contains full requirement→story→approver trace.
- Changed workflow version deploys without breaking in-flight executions.

## Out of scope
Production cluster, multi-tenancy, real Jira/GitHub writes (stubs with
idempotency keys only), Squad re-run (separate condition in pilot report).
