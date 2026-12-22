CREATE TABLE users (
  id text PRIMARY KEY, email citext UNIQUE NOT NULL,
  password_hash text NOT NULL,
  role text NOT NULL DEFAULT 'user' CHECK (role IN ('admin','user')),
  created_at timestamptz NOT NULL DEFAULT now());
CREATE TABLE sessions (
  id text PRIMARY KEY, user_id text NOT NULL REFERENCES users(id),
  token_hash text NOT NULL, expires_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(), revoked_at timestamptz);
CREATE TABLE password_reset_tokens (
  id text PRIMARY KEY, user_id text NOT NULL REFERENCES users(id),
  token_hash text UNIQUE NOT NULL, expires_at timestamptz NOT NULL,
  used_at timestamptz);
CREATE TABLE tasks (
  id text PRIMARY KEY, owner_id text NOT NULL REFERENCES users(id),
  title text NOT NULL CHECK (char_length(title) <= 200), notes text,
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open','in_progress','done')),
  due_date timestamptz, created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now());
CREATE INDEX tasks_owner_status ON tasks(owner_id, status);
CREATE INDEX tasks_owner_due ON tasks(owner_id, due_date);
CREATE TABLE audit_log (
  id text PRIMARY KEY, event text NOT NULL, user_id text,
  metadata jsonb NOT NULL DEFAULT '{}', created_at timestamptz NOT NULL DEFAULT now());
