# Contract Freeze Drafts (Gate 2)

Freeze = these artifacts versioned and identical in both repos before build.
Changes after freeze require a version bump + consumer notification.

1. **contracts/openapi.yaml** — full draft in gate2/openapi-full.yaml:
   auth + tasks + health, standard error model
   `{ error: { code, message, requestId } }`, cursor pagination
   (`?cursor=&limit=&status=&sort=dueDate`), session-cookie security scheme.
2. **docs/authz-matrix.md** — already frozen in scaffold; negative cases
   (cross-user 404, admin read-only, token reuse) are mandatory tests.
3. **DB schema + migration** — gate2/db-schema.md + 0001_init.sql:
   users, sessions, password_reset_tokens (hashed, single-use, expiry),
   tasks (owner FK, status check), audit_log (append-only).
4. **UX spec** — chosen option's tokens/components/states into docs/ux-spec.md.
5. **Test skeletons** — gate2/test-skeletons.md traceability:
   every PILOT story -> contract tests + E2E tests, incl. negative authz.
