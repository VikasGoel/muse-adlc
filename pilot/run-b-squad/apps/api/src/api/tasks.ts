// PILOT-14/21-24 tasks handlers - owner: api agent
import { randomUUID } from "node:crypto";
import { InMemoryUserStore, type Task, type User } from "../data/user-store.ts";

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
