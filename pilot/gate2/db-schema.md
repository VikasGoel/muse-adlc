# DB Schema Draft (Postgres)

- users(id, email unique citext, password_hash argon2id, role check admin|user, created_at)
- sessions(id, user_id FK, token_hash, expires_at, created_at, revoked_at)
- password_reset_tokens(id, user_id FK, token_hash unique, expires_at, used_at)
- tasks(id, owner_id FK, title, notes, status check open|in_progress|done,
  due_date, created_at, updated_at; index owner_id+status, owner_id+due_date)
- audit_log(id, event, user_id nullable, metadata jsonb scrubbed, created_at)
  append-only: revoke UPDATE/DELETE from app role.
Migration: 0001_init.sql (gate2). Reversible via 0001_down.sql in build phase.
