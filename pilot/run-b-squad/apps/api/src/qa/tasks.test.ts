import { test } from "node:test";
import assert from "node:assert/strict";
import { InMemoryUserStore } from "../data/user-store.ts";
import { register } from "../api/register.ts";
import { createTask, getTask, updateTask, deleteTask, listTasks } from "../api/tasks.ts";

async function setup() {
  const store = new InMemoryUserStore();
  await register(store, { email: "a@example.com", password: "correct horse battery" });
  await register(store, { email: "b@example.com", password: "correct horse battery" });
  await register(store, { email: "admin@example.com", password: "correct horse battery" });
  const a = store.findByEmail("a@example.com")!, b = store.findByEmail("b@example.com")!;
  const admin = store.findByEmail("admin@example.com")!; admin.role = "admin";
  return { store, a, b, admin };
}
test("PILOT-14 client-supplied role is ignored at registration", async () => {
  const store = new InMemoryUserStore();
  const res: any = await register(store, { email: "x@example.com", password: "correct horse battery", role: "admin" } as any);
  assert.equal(res.body.role, "user");
});
test("PILOT-21/22 own CRUD; other user gets 404 everywhere", async () => {
  const { store, a, b } = await setup();
  const created: any = createTask(store, a, { title: "Ship pilot", ownerId: b.id });
  assert.equal(created.status, 201); assert.equal(created.body.ownerId, a.id);
  const id = created.body.id;
  assert.equal(getTask(store, a, id).status, 200);
  assert.equal(getTask(store, b, id).status, 404);
  assert.equal(updateTask(store, b, id, { title: "hijack" }).status, 404);
  assert.equal(deleteTask(store, b, id).status, 404);
  assert.equal(updateTask(store, a, id, { status: "done" }).status, 200);
  assert.equal(deleteTask(store, a, id).status, 204);
  assert.equal(createTask(store, null, { title: "anon" }).status, 401);
});
test("PILOT-23 list pagination, filter, sort; own only", async () => {
  const { store, a, b } = await setup();
  for (let i = 0; i < 5; i++) createTask(store, a, { title: `t${i}`, status: i % 2 ? "done" : "open", dueDate: `2027-01-0${5 - i}` });
  createTask(store, b, { title: "b-task" });
  const page1: any = listTasks(store, a, { limit: 2 });
  assert.equal(page1.body.items.length, 2); assert.ok(page1.body.nextCursor);
  assert.equal(page1.body.items[0].title, "t4"); // earliest due date first
  const page2: any = listTasks(store, a, { limit: 2, cursor: page1.body.nextCursor });
  assert.equal(page2.body.items.length, 2);
  const done: any = listTasks(store, a, { status: "done" });
  assert.ok(done.body.items.every((t: any) => t.status === "done" && t.ownerId === a.id));
});
test("PILOT-24 admin lists all read-only; edit/delete others 403", async () => {
  const { store, a, admin } = await setup();
  const created: any = createTask(store, a, { title: "a-task" });
  const all: any = listTasks(store, admin, {});
  assert.ok(all.body.items.some((t: any) => t.id === created.body.id));
  assert.equal(getTask(store, admin, created.body.id).status, 200);
  assert.equal(updateTask(store, admin, created.body.id, { title: "admin edit" }).status, 403);
  assert.equal(deleteTask(store, admin, created.body.id).status, 403);
});
