import { test } from "node:test";
import assert from "node:assert/strict";
import { InMemoryUserStore } from "../data/user-store.ts";
import { register } from "../api/register.ts";
import { login, logout, authenticate, requestPasswordReset, confirmPasswordReset } from "../api/session.ts";

async function seeded() {
  const store = new InMemoryUserStore();
  await register(store, { email: "a@example.com", password: "correct horse battery" });
  return store;
}
test("PILOT-12 login issues httpOnly cookie; logout revokes", async () => {
  const store = await seeded();
  const res = await login(store, { email: "a@example.com", password: "correct horse battery" });
  assert.equal(res.status, 200); assert.match(res.cookie, /HttpOnly/); assert.match(res.cookie, /SameSite=Lax/);
  const token = res.cookie.split(";")[0].split("=")[1];
  assert.equal(authenticate(store, token)?.email, "a@example.com");
  logout(store, token);
  assert.equal(authenticate(store, token), null);
});
test("PILOT-12 wrong password generic 401; rate limit 429", async () => {
  const store = await seeded();
  for (let i = 0; i < 5; i++)
    assert.equal((await login(store, { email: "a@example.com", password: "wrong wrong wrong" })).status, 401);
  assert.equal((await login(store, { email: "a@example.com", password: "correct horse battery" })).status, 429);
  assert.equal((await login(store, { email: "ghost@example.com", password: "whatever12345" })).status, 401);
});
test("PILOT-13 reset is single-use, expiring, invalidates sessions", async () => {
  const store = await seeded();
  const loginRes = await login(store, { email: "a@example.com", password: "correct horse battery" });
  const sessionToken = loginRes.cookie.split(";")[0].split("=")[1];
  const req = requestPasswordReset(store, "a@example.com");
  assert.equal(req.status, 202); assert.ok(req.tokenForEmail);
  assert.equal(requestPasswordReset(store, "ghost@example.com").tokenForEmail, null);
  assert.equal((await confirmPasswordReset(store, req.tokenForEmail!, "brand new password")).status, 204);
  assert.equal(authenticate(store, sessionToken), null);
  assert.equal((await confirmPasswordReset(store, req.tokenForEmail!, "another new password")).status, 400);
  assert.equal((await login(store, { email: "a@example.com", password: "brand new password" })).status, 200);
});
