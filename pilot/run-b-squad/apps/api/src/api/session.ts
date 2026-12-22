// PILOT-12/13 session + reset handlers - owner: api agent
import argon2 from "argon2";
import { randomUUID } from "node:crypto";
import { InMemoryUserStore } from "../data/user-store.ts";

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
