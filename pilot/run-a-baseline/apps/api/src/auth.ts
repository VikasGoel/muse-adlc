// PILOT-11 Registration
import argon2 from "argon2";
import { randomUUID } from "node:crypto";

export interface User { id: string; email: string; passwordHash: string; role: "admin" | "user"; createdAt: string; }
export interface Task { id: string; ownerId: string; title: string; notes: string | null; status: "open" | "in_progress" | "done"; dueDate: string | null; createdAt: string; updatedAt: string; }
export interface AuditEvent { event: string; userId: string | null; at: string; }

export class InMemoryUserStore {
  users = new Map<string, User>();
  audit: AuditEvent[] = [];
  sessions = new Map<string, { userId: string; expiresAt: number; revoked: boolean }>();
  resetTokens = new Map<string, { userId: string; expiresAt: number; usedAt: number | null }>();
  loginAttempts = new Map<string, number[]>();
  tasks = new Map<string, Task>();
  findByEmail(email: string) { return this.users.get(email.toLowerCase()); }
  insert(user: User) { this.users.set(user.email, user); }
  log(event: string, userId: string | null) { this.audit.push({ event, userId, at: new Date().toISOString() }); }
}

export type RegisterResult =
  | { status: 201; body: { id: string; email: string; role: string } }
  | { status: 400; body: { error: { code: string; message: string; requestId: string } } }
  | { status: 202; body: { message: string } };

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function register(store: InMemoryUserStore, input: { email?: unknown; password?: unknown }): Promise<RegisterResult> {
  const requestId = randomUUID();
  const email = typeof input.email === "string" ? input.email.trim().toLowerCase() : "";
  const password = typeof input.password === "string" ? input.password : "";
  if (!EMAIL.test(email) || password.length < 12) {
    return { status: 400, body: { error: { code: "VALIDATION", message: "Valid email and password of at least 12 characters required.", requestId } } };
  }
  if (store.findByEmail(email)) {
    // No account enumeration: same generic acceptance, no new account.
    store.log("register.duplicate_attempt", null);
    return { status: 202, body: { message: "If this email can be registered, you will receive next steps." } };
  }
  const user: User = { id: randomUUID(), email, passwordHash: await argon2.hash(password, { type: argon2.argon2id }), role: "user", createdAt: new Date().toISOString() };
  store.insert(user);
  store.log("register.success", user.id);
  return { status: 201, body: { id: user.id, email: user.email, role: user.role } };
}

// PILOT-12 login/logout + PILOT-13 password reset
import { createHash, randomBytes } from "node:crypto";
const sha256 = (s: string) => createHash("sha256").update(s).digest("hex");
const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 7;
const RESET_TTL_MS = 1000 * 60 * 30;
const RATE_WINDOW_MS = 1000 * 60 * 15;
const RATE_MAX = 5;

export async function login(store: InMemoryUserStore, input: { email?: unknown; password?: unknown }, now = Date.now()) {
  const email = typeof input.email === "string" ? input.email.trim().toLowerCase() : "";
  const password = typeof input.password === "string" ? input.password : "";
  const attempts = (store.loginAttempts.get(email) ?? []).filter((t) => now - t < RATE_WINDOW_MS);
  if (attempts.length >= RATE_MAX) return { status: 429 as const, body: { error: { code: "RATE_LIMITED", message: "Too many attempts. Try again later.", requestId: randomUUID() } } };
  const user = store.findByEmail(email);
  const ok = user ? await argon2.verify(user.passwordHash, password).catch(() => false) : false;
  if (!user || !ok) {
    attempts.push(now); store.loginAttempts.set(email, attempts);
    store.log("login.failure", user?.id ?? null);
    return { status: 401 as const, body: { error: { code: "INVALID_CREDENTIALS", message: "Invalid email or password.", requestId: randomUUID() } } };
  }
  store.loginAttempts.delete(email);
  const token = randomBytes(32).toString("base64url");
  store.sessions.set(sha256(token), { userId: user.id, expiresAt: now + SESSION_TTL_MS, revoked: false });
  store.log("login.success", user.id);
  return { status: 200 as const, body: { id: user.id, email: user.email, role: user.role },
           cookie: `session=${token}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${SESSION_TTL_MS / 1000}` };
}

export function authenticate(store: InMemoryUserStore, token: string, now = Date.now()) {
  const s = store.sessions.get(sha256(token));
  if (!s || s.revoked || s.expiresAt < now) return null;
  return [...store.users.values()].find((u) => u.id === s.userId) ?? null;
}

export function logout(store: InMemoryUserStore, token: string) {
  const s = store.sessions.get(sha256(token));
  if (s) { s.revoked = true; store.log("logout", s.userId); }
  return { status: 204 as const, cookie: "session=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0" };
}

export function requestPasswordReset(store: InMemoryUserStore, emailRaw: unknown, now = Date.now()) {
  const email = typeof emailRaw === "string" ? emailRaw.trim().toLowerCase() : "";
  const user = store.findByEmail(email);
  let token: string | null = null;
  if (user) {
    token = randomBytes(32).toString("base64url");
    store.resetTokens.set(sha256(token), { userId: user.id, expiresAt: now + RESET_TTL_MS, usedAt: null });
    store.log("password_reset.requested", user.id);
  }
  // Always 202; token returned here only as the email-delivery seam for tests.
  return { status: 202 as const, body: { message: "If the account exists, reset instructions were sent." }, tokenForEmail: token };
}

export async function confirmPasswordReset(store: InMemoryUserStore, token: string, newPassword: string, now = Date.now()) {
  const rec = store.resetTokens.get(sha256(token));
  if (!rec || rec.usedAt !== null || rec.expiresAt < now || newPassword.length < 12) {
    return { status: 400 as const, body: { error: { code: "INVALID_TOKEN", message: "Reset link is invalid or expired.", requestId: randomUUID() } } };
  }
  const user = [...store.users.values()].find((u) => u.id === rec.userId);
  if (!user) return { status: 400 as const, body: { error: { code: "INVALID_TOKEN", message: "Reset link is invalid or expired.", requestId: randomUUID() } } };
  user.passwordHash = await argon2.hash(newPassword, { type: argon2.argon2id });
  rec.usedAt = now;
  for (const s of store.sessions.values()) if (s.userId === user.id) s.revoked = true;
  store.log("password_reset.completed", user.id);
  return { status: 204 as const };
}

// PILOT-14 roles + PILOT-21..24 tasks CRUD (authz matrix enforced server-side)
const err = (status: number, code: string, message: string) =>
  ({ status, body: { error: { code, message, requestId: randomUUID() } } });
const STATUSES = ["open", "in_progress", "done"];

export function createTask(store: InMemoryUserStore, actor: User | null, input: any) {
  if (!actor) return err(401, "UNAUTHENTICATED", "Sign in required.");
  const title = typeof input?.title === "string" ? input.title.trim() : "";
  if (!title || title.length > 200) return err(400, "VALIDATION", "Title required (max 200 chars).");
  const status = STATUSES.includes(input?.status) ? input.status : "open";
  const now = new Date().toISOString();
  // Ownership and role come from the session, never client input.
  const task: Task = { id: randomUUID(), ownerId: actor.id, title,
    notes: typeof input?.notes === "string" ? input.notes : null, status,
    dueDate: typeof input?.dueDate === "string" ? input.dueDate : null,
    createdAt: now, updatedAt: now };
  store.tasks.set(task.id, task);
  return { status: 201 as const, body: task };
}

function visible(store: InMemoryUserStore, actor: User | null, id: string) {
  const task = store.tasks.get(id);
  if (!task || !actor) return null;
  if (task.ownerId === actor.id || actor.role === "admin") return task;
  return null; // other user's task: 404, never 403 (no existence leak)
}

export function getTask(store: InMemoryUserStore, actor: User | null, id: string) {
  if (!actor) return err(401, "UNAUTHENTICATED", "Sign in required.");
  const task = visible(store, actor, id);
  return task ? { status: 200 as const, body: task } : err(404, "NOT_FOUND", "Task not found.");
}

export function updateTask(store: InMemoryUserStore, actor: User | null, id: string, input: any) {
  if (!actor) return err(401, "UNAUTHENTICATED", "Sign in required.");
  const task = visible(store, actor, id);
  if (!task) return err(404, "NOT_FOUND", "Task not found.");
  if (task.ownerId !== actor.id) return err(403, "READ_ONLY", "Admins have read-only access to other users' tasks.");
  if (typeof input?.title === "string") {
    const title = input.title.trim();
    if (!title || title.length > 200) return err(400, "VALIDATION", "Title required (max 200 chars).");
    task.title = title;
  }
  if (STATUSES.includes(input?.status)) task.status = input.status;
  if (typeof input?.notes === "string" || input?.notes === null) task.notes = input.notes;
  if (typeof input?.dueDate === "string" || input?.dueDate === null) task.dueDate = input.dueDate;
  task.updatedAt = new Date().toISOString();
  return { status: 200 as const, body: task };
}

export function deleteTask(store: InMemoryUserStore, actor: User | null, id: string) {
  if (!actor) return err(401, "UNAUTHENTICATED", "Sign in required.");
  const task = visible(store, actor, id);
  if (!task) return err(404, "NOT_FOUND", "Task not found.");
  if (task.ownerId !== actor.id) return err(403, "READ_ONLY", "Admins have read-only access to other users' tasks.");
  store.tasks.delete(id);
  return { status: 204 as const };
}

export function listTasks(store: InMemoryUserStore, actor: User | null,
  opts: { cursor?: string; limit?: number; status?: string; sort?: string } = {}) {
  if (!actor) return err(401, "UNAUTHENTICATED", "Sign in required.");
  const limit = Math.min(100, Math.max(1, opts.limit ?? 25));
  let items = [...store.tasks.values()].filter((t) => actor.role === "admin" || t.ownerId === actor.id);
  if (opts.status && STATUSES.includes(opts.status)) items = items.filter((t) => t.status === opts.status);
  const key = opts.sort === "createdAt" ? "createdAt" : "dueDate";
  items.sort((x, y) => String(x[key] ?? "9999").localeCompare(String(y[key] ?? "9999")) || x.createdAt.localeCompare(y.createdAt));
  const offset = opts.cursor ? Number(Buffer.from(opts.cursor, "base64url").toString()) || 0 : 0;
  const page = items.slice(offset, offset + limit);
  const nextCursor = offset + limit < items.length ? Buffer.from(String(offset + limit)).toString("base64url") : null;
  return { status: 200 as const, body: { items: page, nextCursor } };
}
