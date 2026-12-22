# PRD — CRUD App with Auth (Pilot Golden Project)

Status: frozen pilot input (Gate 1). Identical for Run A and Run B.
Stack note: TypeScript pilot adapter only; framework core stays stack-agnostic.

## Problem
Prove the agentic delivery pipeline on a small auth-heavy product: registration,
login/logout, password reset, role-based access, owned CRUD, auth audit log.

## Users
- User: manages own tasks.
- Admin: read-only view of all tasks; cannot edit others' tasks.

## Scope
Epics PILOT-1 Identity & access, PILOT-2 Owned CRUD entity (Task),
PILOT-3 Audit & operability. See docs/backlog.md (11 stories).

## Non-goals
Production data/PII, social login, MFA, billing, multi-tenancy, mobile apps.

## Success metrics
Pilot metrics in squad-pilot-plan.md: completion, first-pass review,
rework loops, acceptance pass rate, escaped defects, cost/story, audit completeness.
