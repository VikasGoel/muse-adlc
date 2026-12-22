# Frozen Pilot Backlog (Gate 1)

Jira-shaped; keys are placeholders until a real Jira project exists.
Identical for Run A and Run B. Changing stories mid-pilot invalidates the A/B.

## Epic PILOT-1 — Identity & access
- PILOT-11 Registration — Argon2id, no account enumeration.
  Given a new email, when registering with a valid password, then account is created.
  Given an existing email, when registering, then response does not reveal existence.
- PILOT-12 Login/logout — httpOnly SameSite session, generic failure, rate limit.
- PILOT-13 Password reset — single-use expiring token, hashed at rest,
  reset invalidates existing sessions; token reuse must fail.
- PILOT-14 Roles — admin/user enforced server-side per docs/authz-matrix.md;
  client-supplied role must be ignored.

## Epic PILOT-2 — Owned CRUD entity (Task)
- PILOT-21 Create/read own tasks — ownership from session, never client input.
- PILOT-22 Update/delete own tasks — another user's task returns 404.
- PILOT-23 List — pagination, status filter, due-date sort per contract.
- PILOT-24 Admin view — admin lists all tasks read-only; admin edit of
  another user's task must fail.

## Epic PILOT-3 — Audit & operability
- PILOT-31 Auth audit log — append-only; never log passwords/tokens.
- PILOT-32 Health + structured logs — /health, request IDs, PII scrubbed.
- PILOT-33 Release notes + rollback note — human-approved.
