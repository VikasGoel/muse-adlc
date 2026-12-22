// PILOT-11 data layer - owner: data agent
import argon2 from "argon2";
import { randomUUID } from "node:crypto";

export interface User { id: string; email: string; passwordHash: string; role: "admin" | "user"; createdAt: string; }
export interface AuditEvent { event: string; userId: string | null; at: string; }

export class InMemoryUserStore {
  users = new Map<string, User>();
  audit: AuditEvent[] = [];
  findByEmail(email: string) { return this.users.get(email.toLowerCase()); }
  insert(user: User) { this.users.set(user.email, user); }
  log(event: string, userId: string | null) { this.audit.push({ event, userId, at: new Date().toISOString() }); }
}

