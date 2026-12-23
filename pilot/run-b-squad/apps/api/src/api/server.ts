// PILOT-31/32 audit + health/structured logs; HTTP layer over frozen contract
import { createServer } from "node:http";
import { randomUUID } from "node:crypto";
import { InMemoryUserStore } from "../data/user-store.ts";
import { register } from "./register.ts";
import { login, logout, authenticate, requestPasswordReset, confirmPasswordReset } from "./session.ts";
import { createTask, getTask, updateTask, deleteTask, listTasks } from "./tasks.ts";

export function scrub(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(scrub);
  if (value && typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>))
      out[k] = /password|token|cookie|authorization/i.test(k) ? "[scrubbed]" : scrub(v);
    return out;
  }
  return value;
}

export function createApp(store = new InMemoryUserStore(), log: (line: string) => void = (l) => console.log(l)) {
  return createServer(async (req, res) => {
    const requestId = randomUUID();
    const url = new URL(req.url ?? "/", "http://localhost");
    const send = (status: number, body?: unknown, cookie?: string) => {
      res.writeHead(status, { "content-type": "application/json", "x-request-id": requestId,
        "access-control-allow-origin": "http://localhost:5173", "access-control-allow-credentials": "true",
        "access-control-allow-headers": "content-type", "access-control-allow-methods": "GET,POST,PATCH,DELETE,OPTIONS",
        ...(cookie ? { "set-cookie": cookie } : {}) });
      res.end(body === undefined ? "" : JSON.stringify(body));
      log(JSON.stringify(scrub({ requestId, method: req.method, path: url.pathname, status })));
    };
    if (req.method === "OPTIONS") return send(204);
    let raw = "";
    for await (const chunk of req) raw += chunk;
    let body: any = {};
    try { body = raw ? JSON.parse(raw) : {}; } catch { return send(400, { error: { code: "BAD_JSON", message: "Invalid JSON.", requestId } }); }
    const cookieToken = /(?:^|;\s*)session=([^;]+)/.exec(req.headers.cookie ?? "")?.[1] ?? "";
    const actor = cookieToken ? authenticate(store, decodeURIComponent(cookieToken)) : null;
    const taskMatch = /^\/tasks\/([^/]+)$/.exec(url.pathname);
    try {
      if (req.method === "GET" && url.pathname === "/health") return send(200, { status: "ok", requestId });
      if (req.method === "POST" && url.pathname === "/auth/register") { const r: any = await register(store, body); return send(r.status, r.body); }
      if (req.method === "POST" && url.pathname === "/auth/login") { const r: any = await login(store, body); return send(r.status, r.body, r.cookie); }
      if (req.method === "POST" && url.pathname === "/auth/logout") { const r: any = logout(store, decodeURIComponent(cookieToken)); return send(r.status, undefined, r.cookie); }
      if (req.method === "POST" && url.pathname === "/auth/password-reset") { const r: any = requestPasswordReset(store, body.email); return send(r.status, r.body); }
      if (req.method === "POST" && url.pathname === "/auth/password-reset/confirm") { const r: any = await confirmPasswordReset(store, body.token ?? "", body.password ?? ""); return send(r.status, r.body); }
      if (req.method === "GET" && url.pathname === "/tasks") {
        const r: any = listTasks(store, actor, { cursor: url.searchParams.get("cursor") ?? undefined,
          limit: Number(url.searchParams.get("limit") ?? 25), status: url.searchParams.get("status") ?? undefined,
          sort: url.searchParams.get("sort") ?? undefined });
        return send(r.status, r.body);
      }
      if (req.method === "POST" && url.pathname === "/tasks") { const r: any = createTask(store, actor, body); return send(r.status, r.body); }
      if (taskMatch && req.method === "GET") { const r: any = getTask(store, actor, taskMatch[1]); return send(r.status, r.body); }
      if (taskMatch && req.method === "PATCH") { const r: any = updateTask(store, actor, taskMatch[1], body); return send(r.status, r.body); }
      if (taskMatch && req.method === "DELETE") { const r: any = deleteTask(store, actor, taskMatch[1]); return send(r.status, r.body); }
      return send(404, { error: { code: "NOT_FOUND", message: "Route not found.", requestId } });
    } catch {
      return send(500, { error: { code: "INTERNAL", message: "Internal error.", requestId } });
    }
  });
}
