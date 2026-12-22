// PILOT-11 data layer - owner: data agent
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

