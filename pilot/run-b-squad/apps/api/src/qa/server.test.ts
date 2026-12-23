import { test } from "node:test";
import assert from "node:assert/strict";
import { InMemoryUserStore } from "../data/user-store.ts";
import { createApp, scrub } from "../api/server.ts";

test("PILOT-32 health + requestId; PILOT-31 audit has no secrets; HTTP auth flow", async () => {
  const store = new InMemoryUserStore();
  const logs: string[] = [];
  const app = createApp(store, (l) => logs.push(l));
  await new Promise<void>((r) => app.listen(0, r));
  const base = `http://127.0.0.1:${(app.address() as any).port}`;
  try {
    const health = await fetch(`${base}/health`);
    assert.equal(health.status, 200); assert.ok(health.headers.get("x-request-id"));
    const reg = await fetch(`${base}/auth/register`, { method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ email: "a@example.com", password: "correct horse battery" }) });
    assert.equal(reg.status, 201);
    const loginRes = await fetch(`${base}/auth/login`, { method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ email: "a@example.com", password: "correct horse battery" }) });
    assert.equal(loginRes.status, 200);
    const cookie = loginRes.headers.get("set-cookie")!.split(";")[0];
    const created = await fetch(`${base}/tasks`, { method: "POST", headers: { "content-type": "application/json", cookie },
      body: JSON.stringify({ title: "via http" }) });
    assert.equal(created.status, 201);
    const anon = await fetch(`${base}/tasks`);
    assert.equal(anon.status, 401);
    const auditText = JSON.stringify(store.audit);
    assert.ok(!auditText.includes("correct horse"));
    assert.ok(store.audit.some((e) => e.event === "login.success"));
    assert.ok(logs.every((l) => !l.includes("correct horse")));
    assert.deepEqual(scrub({ password: "x", nested: { token: "y", ok: 1 } }),
      { password: "[scrubbed]", nested: { token: "[scrubbed]", ok: 1 } });
  } finally { app.close(); }
});
