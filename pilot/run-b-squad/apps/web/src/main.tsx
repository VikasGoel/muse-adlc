import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import "./styles.css";

const API = (import.meta as any).env?.VITE_API_URL ?? "http://localhost:3001";
type Task = { id: string; ownerId: string; title: string; notes: string | null;
  status: "open" | "in_progress" | "done"; dueDate: string | null };
type User = { id: string; email: string; role: string };

async function api(path: string, opts: RequestInit = {}) {
  const res = await fetch(`${API}${path}`, { credentials: "include",
    headers: { "content-type": "application/json" }, ...opts });
  const body = res.status === 204 ? null : await res.json().catch(() => null);
  return { status: res.status, body };
}

function AuthCard({ onDone }: { onDone: (u: User) => void }) {
  const [mode, setMode] = useState<"login" | "register" | "forgot">("login");
  const [email, setEmail] = useState(""); const [password, setPassword] = useState("");
  const [msg, setMsg] = useState("");
  async function submit(e: React.FormEvent) {
    e.preventDefault(); setMsg("");
    if (mode === "forgot") {
      await api("/auth/password-reset", { method: "POST", body: JSON.stringify({ email }) });
      setMsg("If the account exists, reset instructions were sent."); return;
    }
    if (mode === "register") {
      const r = await api("/auth/register", { method: "POST", body: JSON.stringify({ email, password }) });
      if (r.status !== 201) { setMsg(r.body?.message ?? "Registration received. Try signing in."); return; }
    }
    const r = await api("/auth/login", { method: "POST", body: JSON.stringify({ email, password }) });
    if (r.status === 200) onDone(r.body); else setMsg(r.body?.error?.message ?? "Sign-in failed.");
  }
  return (<main className="auth"><form className="card" onSubmit={submit} aria-label={mode}>
    <h1>{mode === "login" ? "Sign in" : mode === "register" ? "Create account" : "Reset password"}</h1>
    <label>Email<input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} /></label>
    {mode !== "forgot" && <label>Password<input type="password" required minLength={12}
      value={password} onChange={(e) => setPassword(e.target.value)} /></label>}
    {mode === "register" && <p className="hint">At least 12 characters.</p>}
    {msg && <p role="alert" className="error">{msg}</p>}
    <button className="primary" type="submit">{mode === "login" ? "Sign in" : mode === "register" ? "Register" : "Send reset link"}</button>
    <nav>
      {mode !== "login" && <button type="button" onClick={() => setMode("login")}>Sign in</button>}
      {mode !== "register" && <button type="button" onClick={() => setMode("register")}>Create account</button>}
      {mode !== "forgot" && <button type="button" onClick={() => setMode("forgot")}>Forgot password</button>}
    </nav></form></main>);
}

function App() {
  const [user, setUser] = useState<User | null>(null);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [filter, setFilter] = useState("all");
  const [cursor, setCursor] = useState<string | null>(null);
  const [editing, setEditing] = useState<Task | "new" | null>(null);
  const [error, setError] = useState(""); const [loading, setLoading] = useState(false);
  async function load(reset = true, cur?: string) {
    setLoading(true);
    const q = new URLSearchParams({ limit: "25" });
    if (filter !== "all") q.set("status", filter);
    if (cur) q.set("cursor", cur);
    const r = await api(`/tasks?${q}`);
    setLoading(false);
    if (r.status === 200) { setTasks(reset ? r.body.items : [...tasks, ...r.body.items]); setCursor(r.body.nextCursor); }
    else if (r.status === 401) setUser(null); else setError("Could not load tasks.");
  }
  useEffect(() => { if (user) load(); }, [user, filter]);
  if (!user) return <AuthCard onDone={setUser} />;
  const readOnly = (t: Task) => user.role === "admin" && t.ownerId !== user.id;
  return (<div>
    <header className="appbar"><strong>Tasks</strong>
      <span>{user.email} <span className="badge">{user.role}</span></span>
      <button onClick={async () => { await api("/auth/logout", { method: "POST" }); setUser(null); }}>Log out</button></header>
    <main className="list">
      {user.role === "admin" && <p className="banner">Admin view: other users' tasks are read-only.</p>}
      {error && <p role="alert" className="error">{error} <button onClick={() => load()}>Retry</button></p>}
      <div className="chips" role="tablist" aria-label="Status filter">
        {["all", "open", "in_progress", "done"].map((s) =>
          <button key={s} aria-selected={filter === s} className={filter === s ? "chip on" : "chip"}
            onClick={() => setFilter(s)}>{s.replace("_", " ")}</button>)}
        <button className="primary" onClick={() => setEditing("new")}>New task</button></div>
      {loading && <p aria-busy="true">Loading…</p>}
      {!loading && tasks.length === 0 && <div className="empty"><p>No tasks yet.</p>
        <button className="primary" onClick={() => setEditing("new")}>Create your first task</button></div>}
      <ul>{tasks.map((t) => <li key={t.id} className="row">
        <span className="title">{t.title}</span><span className="badge">{t.status.replace("_", " ")}</span>
        {t.dueDate && <time>{t.dueDate.slice(0, 10)}</time>}
        {user.role === "admin" && <span className="owner">{t.ownerId.slice(0, 8)}</span>}
        {!readOnly(t) && <><button onClick={() => setEditing(t)}>Edit</button>
          <button onClick={async () => { if (confirm(`Delete "${t.title}"?`)) {
            await api(`/tasks/${t.id}`, { method: "DELETE" }); load(); } }}>Delete</button></>}
      </li>)}</ul>
      {cursor && <button onClick={() => load(false, cursor)}>Load more</button>}
    </main>
    {editing && <TaskDrawer task={editing === "new" ? null : editing}
      onClose={() => setEditing(null)} onSaved={() => { setEditing(null); load(); }} />}
  </div>);
}

function TaskDrawer({ task, onClose, onSaved }: { task: Task | null; onClose: () => void; onSaved: () => void }) {
  const [title, setTitle] = useState(task?.title ?? "");
  const [notes, setNotes] = useState(task?.notes ?? "");
  const [status, setStatus] = useState(task?.status ?? "open");
  const [dueDate, setDueDate] = useState(task?.dueDate?.slice(0, 10) ?? "");
  const [msg, setMsg] = useState("");
  useEffect(() => {
    const h = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", h); return () => window.removeEventListener("keydown", h);
  }, [onClose]);
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const payload = { title, notes: notes || null, status, dueDate: dueDate || null };
    const r = task ? await api(`/tasks/${task.id}`, { method: "PATCH", body: JSON.stringify(payload) })
                   : await api("/tasks", { method: "POST", body: JSON.stringify(payload) });
    if (r.status === 200 || r.status === 201) onSaved();
    else setMsg(r.body?.error?.message ?? "Save failed.");
  }
  return (<div className="scrim" onClick={onClose}>
    <form className="drawer" role="dialog" aria-modal="true" aria-label={task ? "Edit task" : "New task"}
      onClick={(e) => e.stopPropagation()} onSubmit={submit}>
      <h2>{task ? "Edit task" : "New task"}</h2>
      <label>Title<input autoFocus required maxLength={200} value={title} onChange={(e) => setTitle(e.target.value)} /></label>
      <label>Notes<textarea value={notes} onChange={(e) => setNotes(e.target.value)} /></label>
      <label>Status<select value={status} onChange={(e) => setStatus(e.target.value as Task["status"])}>
        <option value="open">Open</option><option value="in_progress">In progress</option><option value="done">Done</option></select></label>
      <label>Due date<input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} /></label>
      {msg && <p role="alert" className="error">{msg}</p>}
      <div className="actions"><button type="button" onClick={onClose}>Cancel</button>
        <button className="primary" type="submit">Save</button></div>
    </form></div>);
}

createRoot(document.getElementById("root")!).render(<React.StrictMode><App /></React.StrictMode>);
