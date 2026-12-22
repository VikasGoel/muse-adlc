// PILOT-11 registration handler - owner: api agent
import argon2 from "argon2";
import { randomUUID } from "node:crypto";
import { InMemoryUserStore, type User } from "../data/user-store.ts";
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
