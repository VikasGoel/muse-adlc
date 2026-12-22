# Squad Evaluation — Fit for a Highly Regulated Financial Enterprise

Prepared Dec 22, 2026, for Vikas's agentic development framework.
Context decisions already made: stack-agnostic core; epics/stories in Jira; first golden project = CRUD app with auth.

## Verdict up front

**Squad helps, and it is worth piloting — as the team-execution layer inside the framework, not as the framework's control plane.**

- Adopt Squad's patterns now: repo-resident agent charters, persistent per-agent history, shared decisions ledger, routing, parallel specialists, reviewer lockout, and a scribe/audit role. These map cleanly onto the Blueprint v1.0 agent contracts.
- Pilot Squad itself as one coding-harness/team adapter under our Orchestrator, on the CRUD-with-auth golden project, with the guardrails in §5.
- Do **not** standardize on Squad yet as the enterprise orchestration/governance layer for regulated delivery. It is young, fast-moving, GitHub-centric, and its governance is convention-and-hooks based rather than policy-as-code with formal audit, identity, and segregation-of-duties enforcement. Those controls must come from the layers around it (Jira workflow, GitHub Enterprise controls, CI policy gates, SIEM, and a durable orchestrator).

## 1. What Squad is

Squad (github/squad, MIT-licensed) gives a human-led team of AI specialists — lead, frontend, backend, tester, scribe — that live as files in a `.squad/` directory in the repo and carry context across sessions, with the human in charge of priorities, approvals, and final changes. It initializes per AI client (GitHub Copilot CLI/VS Code, Claude Code, Cursor, Codex, Kiro, OpenCode, Antigravity), all sharing one `.squad/` team. Source: https://github.com/github/squad

Key mechanics relevant to us:
- **Charters + histories:** each agent has a role/boundary charter and a history file of project learnings, committed to git.
- **Decisions ledger:** a shared `decisions.md` all agents read — architecture choices, conventions, constraints as versioned memory.
- **Coordinator + routing:** requests are routed to specialists who work in parallel; results are combined for human review.
- **Reviewer lockout:** when a reviewer rejects work, revisions go to a different agent — a real segregation-of-duties pattern.
- **Ralph (work monitor):** an autonomous loop that scans GitHub issues/PRs/CI failures and routes work without waiting for direction.
- **SDK:** programmatic orchestration with custom tools, hook pipelines, file-write guards, PII scrubbing, reviewer lockout, and event monitoring (`@bradygaster/squad-sdk`); plus a .NET package (`Squad.Agents.AI`) that exposes a Squad team as a Microsoft Agent Framework agent.
- **Maturity:** reached 1.0 in October 2026, with a 2.0 line following in November 2026 that broadened client support — i.e., a short stable history and active breaking-change cadence. Pin versions before standardizing. Background: https://olivomarco.github.io/genai-development-techniques/techniques/squad/

## 2. Where Squad helps our blueprint

| Blueprint need | Squad contribution | Fit |
|---|---|---|
| Agent contracts (role, boundaries, checklist) | Charters per agent, versioned in repo | Strong — adopt pattern |
| Persistent project memory | Per-agent history + shared decisions ledger | Strong — adopt pattern, with controls (§4) |
| Parallel Frontend/API/Data/QA build | Coordinator fan-out to specialists | Strong |
| Independent review (maker-checker) | Reviewer lockout protocol | Strong — rare and valuable |
| Audit breadcrumb trail | Decisions + orchestration logs in git | Partial — git history is evidence, not a formal audit system |
| Human gates | Human-led positioning; approvals before final changes | Partial — gates are conversational, not enforced state-machine transitions |
| Jira backlog integration | GitHub issue → branch → PR lifecycle is native; Jira is not | Weak — our Orchestrator must own Jira sync |
| Deterministic pipeline (intake → Gate 1 → Gate 2 → contracts → build) | Coordinator routing is model-driven | Weak — keep our state machine as the control plane |
| Cost budgets / run ledger | SDK event monitoring hooks | Partial — build budgets in Orchestrator |
| Stack-agnosticism | Multi-client since 2.0; team definition is portable files | Moderate — still GitHub-workflow-centric |

## 3. Regulated-enterprise assessment

Scored against what a bank/insurer model-risk, audit, and SDLC-control review will actually ask. (Reference expectations: SOX IT general controls and segregation of duties, SR 11-7-style model risk management, FFIEC/OCC third-party and change-management guidance, DORA operational resilience, EU AI Act record-keeping where applicable.)

**Strengths**
- Human-led by design; not positioned as autonomous replacement for engineers/reviewers.
- Behavior, memory, routing, and decisions are versioned project assets — reviewable in PRs, unlike ephemeral chat state.
- Reviewer lockout supports maker-checker.
- SDK hooks allow file-write guards and PII scrubbing enforced in code, not prompts.
- MIT license; repo-resident files mean no proprietary state lock-in; multi-client support reduces harness lock-in.
- .NET/Microsoft Agent Framework bridge fits Microsoft-stack enterprises.

**Gaps and risks**
1. **Maturity/support:** ~1 year old, 1.0 only since October 2026, breaking changes in the 2.0 line, community/open-source support model — no vendor SLA, no compliance attestations (SOC 2 etc.) for Squad itself. Third-party risk review will treat it as OSS to be internally owned.
2. **Governance is not policy-as-code:** charters and decisions.md guide models; they do not enforce. Enforcement must come from branch protection, CODEOWNERS, required human approvals, CI policy checks (e.g., OPA), and signed commits — outside Squad.
3. **Identity and segregation of duties:** agents typically act under a human's or a shared token's identity. Regulated SDLC needs attributable identity per action, least-privilege scoped tokens per agent role, and proof an agent cannot approve/merge its own work. Squad helps (lockout) but the identity plane is GitHub/Copilot's, and must be configured deliberately.
4. **Shared-memory prompt injection:** decisions/history files are trusted because agents write them; a malicious issue or PR summarized into shared memory can propagate instructions to future sessions. Needs write controls, review of memory changes, and treating external content as data.
5. **Autonomy features vs. control:** Ralph's autonomous queue monitoring and `--yolo`-style approval bypasses are the opposite of regulated change control. Disable or heavily constrain in enterprise use.
6. **Audit/retention/eDiscovery:** git logs and decisions.md are not immutable, retention-managed, SIEM-integrated audit records. Export run events (who/what/model/prompt-artifact versions/tool calls/approvals) to the enterprise log platform.
7. **Data protection:** code and context flow to the underlying AI client/model provider. That is governed by the Copilot/Claude/Codex enterprise agreement (data residency, training exclusion, retention), not by Squad. No production data, secrets, or customer PII in agent context; PII scrubbing hooks as defense-in-depth, not the primary control.
8. **Jira mismatch:** our backlog truth is Jira; Squad's native lifecycle is GitHub Issues. Without our Orchestrator owning Jira sync, traceability (requirement → story → PR → test) will fork.
9. **Supply chain:** npm-global CLI and fast release cadence require internal mirroring, version pinning, SBOM/vulnerability scanning, and change review before upgrades.
10. **Determinism/reproducibility:** model-driven routing means the same story may take different paths. Acceptable for coding assistance; not acceptable as the system of record for regulated process steps — hence the deterministic Orchestrator above it.

**Bottom line for regulated use:** Squad is a productivity and coordination layer with unusually good patterns. The regulated control plane — identity, policy, audit, change management, model risk — must be supplied by enterprise platforms around it. With those in place, a pilot is defensible; without them, it is not.

## 4. Alternatives — by layer, not head-to-head

Squad competes with different tools at different layers. Choosing "instead of Squad" only makes sense per layer.

### A. Method / spec layer (how work is defined)
- **GitHub Spec Kit** — spec-driven development: constitution → specify → clarify → plan → checklist → tasks → analyze → implement → converge, with checkpoints between phases and artifacts in git. Agent-agnostic across Copilot, Claude Code, Gemini CLI, etc. Best fit for our Product/Architect contract artifacts. https://github.github.io/spec-kit/reference/agentic-sdd.html
- **BMAD Method** — full agile lifecycle with named specialist agents (Analyst, PM, UX, Architect, Dev, Test Architect), scale-adaptive planning depth, PRD/epics/stories built in. Closest to our blueprint's front half; heavier process, steep learning curve; governance/audit still DIY. Comparison of centers of gravity: https://bradjolicoeur.com/article/bmad-method-ai-development
- **Microsoft HVE Core (Hypervelocity Engineering)** — governed agentic SDLC for Copilot: Research → Plan → Implement → Review, ~80 encoded standards, compliance/architecture reviews in-workflow, "AI carries the rules, humans keep the judgment." Most governance-forward of the method layer; Copilot-specific and explicitly rapidly evolving — treat as patterns to fork/own, not a stable platform. https://github.com/microsoft/hve-core/
- **Superpowers / AGENTS.md conventions** — lightweight discipline layer (brainstorm → plan → TDD/subagents → review). Good baseline hygiene; not an enterprise framework.

### B. Team-execution layer (who does the coding work) — Squad's layer
- **Squad** — persistent repo-resident team, parallel specialists, reviewer lockout, decisions memory. Best team-identity/memory story; young; GitHub-centric.
- **GitHub Copilot coding agent + custom agents** — native GitHub issue → PR execution with enterprise controls (policies, audit log, IP indemnity under Copilot Enterprise). Less team memory; strongest enterprise procurement posture if already on GitHub Enterprise.
- **Claude Code subagents / agent teams** — strong coding quality, subagent specialization, hooks for governance. Anthropic enterprise terms govern data; team memory is DIY.
- **OpenAI Codex (cloud/CLI)** — sandboxed parallel tasks, PR-native. Similar enterprise-terms consideration.
- **Devin / OpenHands / SWE-agent-style autonomous engineers** — highest autonomy, weakest fit for regulated SDLC control; consider only for isolated, low-risk queues.
- **HarnessRouter-style unified harness layer** — run multiple coding harnesses behind one API and swap per role; complements Squad rather than replacing it (see HarnessRouter addendum).

### C. Orchestration runtime layer (the control plane) — above Squad
- **Microsoft Agent Framework + Azure AI Foundry** — AutoGen + Semantic Kernel convergence; graph workflows, checkpoints, OpenTelemetry observability, MCP/A2A, Foundry governance; cited in regulated contexts (KPMG, Commerzbank). Best default if the enterprise is Azure/.NET-centric. https://azure.microsoft.com/blog/introducing-microsoft-agent-framework/
- **LangGraph (+ LangSmith)** — explicit state-machine graphs, durable checkpointing, human-in-the-loop as a first-class primitive. Best default for Python/TypeScript teams wanting deterministic, auditable flows.
- **Temporal (+ Agents SDK of choice)** — durable execution backbone: workflows survive crashes, pause days for human approval via signals, immutable history as audit evidence. Strongest option when the pipeline itself is a regulated process. https://temporal.io/blog/who-needs-workflows-when-you-have-agents
- **Google ADK / Vertex AI, AWS Bedrock AgentCore + Strands** — cloud-native equivalents; choose by cloud estate.
- **CrewAI / AutoGen-style conversational frameworks** — fast prototypes; weaker determinism and governance; not recommended as a regulated control plane.

### D. Enterprise control layer (non-negotiable in finance, whoever wins above)
Jira workflow + approvals (backlog truth), GitHub Enterprise/ADO branch protection + CODEOWNERS + required reviews, CI policy-as-code (OPA or equivalent), SAST/SCA/secret scanning, artifact signing/SBOM, SIEM export of agent run events, secrets management with scoped short-lived tokens, model/provider enterprise agreements with data-residency and no-training terms, and model-risk documentation for the agent system itself.

## 5. Recommended target architecture (regulated enterprise)

```
Jira (epics/stories/status — system of record)
  ▲ sync (idempotent, human-wins)
Orchestrator — deterministic state machine on Temporal or Microsoft Agent Framework
  (LangGraph if Python/TS estate) · gates · budgets · run ledger → SIEM
  │
  ├─ Product/Architect/UX agents — direct model calls, structured artifacts
  │    (Spec Kit / BMAD patterns for PRD, epics, stories, UX options, ADRs)
  ├─ Execution team — Squad pilot (charters, decisions, reviewer lockout)
  │    or Copilot coding agent / Claude Code / Codex, per enterprise agreement
  └─ QA/Reviewer — independent, maker-checker enforced in GitHub, not just prompts
GitHub Enterprise controls · CI policy gates · branch protection · signed artifacts
```

**Pilot guardrails for Squad on the CRUD-with-auth golden project**
1. Pin Squad version; internal package mirror; upgrade via reviewed PR only.
2. Ralph autonomous mode OFF; no `--yolo`; human approval for tool actions outside the sandbox.
3. Sandbox/worktree execution; no production data, secrets, or customer PII in context; scoped short-lived tokens per agent role.
4. Branch protection: required human review + CODEOWNERS; agents cannot approve or merge; reviewer lockout on.
5. `.squad/` memory changes reviewed like code; external content (issues, web) treated as data, never instructions.
6. SDK hooks: file-write guards, PII scrubbing, tool-call audit export to the run ledger/SIEM.
7. Jira remains backlog truth; Orchestrator syncs story status and links PRs/contracts/tests by Jira key.
8. Success criteria from Blueprint evals: story completion, first-pass review rate, rework loops, cost/story, defects escaping review — compared against a non-Squad baseline run of the same golden project.

## 6. Decision guidance

- If the enterprise is **GitHub + Copilot Enterprise** standardized: pilot Squad now under §5; evaluate HVE Core patterns for the governance layer.
- If **Azure/.NET** standardized: Microsoft Agent Framework as orchestrator; Squad via its .NET bridge as an execution adapter.
- If **process durability/audit** is the dominant concern: Temporal as the backbone regardless of team layer.
- If **method** is the gap (requirements quality, epics/stories): adopt Spec Kit or BMAD patterns first — Squad does not solve the front half of our blueprint.
- In all cases: keep the Blueprint v1.0 core (contracts, gates, Jira, evals) vendor-neutral so Squad — or any layer — can be swapped without redesigning the framework.
