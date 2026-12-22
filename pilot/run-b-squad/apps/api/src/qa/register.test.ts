import { test } from "node:test";
import assert from "node:assert/strict";
import { register } from "../api/register.ts";
import { InMemoryUserStore } from "../data/user-store.ts";

test("PILOT-11 registers a new user with Argon2id hash", async () => {
  const store = new InMemoryUserStore();
  const res = await register(store, { email: "A@Example.com", password: "correct horse battery" });
  assert.equal(res.status, 201);
  const user = store.findByEmail("a@example.com");
  assert.ok(user); assert.match(user.passwordHash, /^\$argon2id\$/);
  assert.equal(user.role, "user");
  assert.equal(store.audit.at(-1)?.event, "register.success");
});
test("PILOT-11 duplicate email does not enumerate or overwrite", async () => {
  const store = new InMemoryUserStore();
  await register(store, { email: "a@example.com", password: "correct horse battery" });
  const before = store.findByEmail("a@example.com")?.passwordHash;
  const res = await register(store, { email: "a@example.com", password: "another long password" });
  assert.equal(res.status, 202);
  assert.equal(store.findByEmail("a@example.com")?.passwordHash, before);
});
test("PILOT-11 rejects invalid email and short password", async () => {
  const store = new InMemoryUserStore();
  assert.equal((await register(store, { email: "nope", password: "correct horse battery" })).status, 400);
  assert.equal((await register(store, { email: "a@example.com", password: "short" })).status, 400);
});
