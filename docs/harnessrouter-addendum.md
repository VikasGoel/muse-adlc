# Addendum to Blueprint v0.1 — a harness layer worth evaluating before you pick the stack

Prepared Mon Dec 21, 2026 (evening). Source: Daily Dose of DS newsletter in your inbox tonight ("Build an AI Software Factory with Claude Code and Codex"), verified against the project repo: https://github.com/HarnessRouter/harnessrouter

## What it is
HarnessRouter is an open-source (Apache-2.0) infrastructure layer that turns existing coding-agent harnesses — Claude Code, Codex, and 30+ others — into plug-and-play backends behind one API. It implements the Unified Harness Protocol (UHP), an OpenAI Responses-compatible contract covering persistent sessions, streaming progress, files/artifacts, cancellation, and structured failures. Community Edition is self-hosted: one Docker container, your own provider keys, ~4 GB disk.

## Where it fits your blueprint (and where it doesn't)
- **It is not your Orchestrator.** Your pipeline logic — gates, story state, retries, approval checkpoints — still lives in LangGraph / Microsoft Agent Framework / your own code. HarnessRouter sits *under* the coding agents.
- **It solves the harness-glue problem for Frontend / API / Database / QA agents.** Instead of hand-rolling session, file, and tool handling per coding agent, each of those four roles calls one API and names the harness per task. That makes your model-routing idea concrete: e.g. Claude Code for planning/review, Codex for implementation, swapped by config, not code.
- **It does not help Product, Architect, or UX agents** — those are reasoning/artifact agents, not coding harnesses. Keep them as direct model calls with structured outputs.
- **Cross-review for free:** the newsletter's factory demo ran two tickets in parallel with agents reviewing each other's work and resolving merge conflicts. That maps directly onto your QA/Reviewer fix loop (cap 2–3 iterations).

## Cautions before adopting
- Young project: open-sourced Aug 14, 2026. Pin a version/digest; don't track latest.
- The container must start as root (entrypoint creates per-session OS users; Console/Gateway run unprivileged). Acceptable on a dev box you control; a real review item for enterprise/work use.
- No bundled model or trial key — you bring provider keys, so cost controls stay yours to enforce in the Orchestrator.
- Session isolation is per-OS-user/workspace, not per-container — weaker than the sandbox-per-agent posture in the blueprint. Keep destructive actions (migrations, prod data) behind your human gates regardless.

## Suggested evaluation (half a day, no commitment)
1. Run Community Edition locally; connect one provider key.
2. Replay one golden-path story twice: Claude Code implements, Codex reviews — then swap. Measure rework loops and defects caught.
3. Decide: adopt as the coding-agent execution layer, or keep direct harness SDKs. Either way the blueprint's contracts (PRD, OpenAPI, schema, tests) are unchanged — which is the point of contract-first.
