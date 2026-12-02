---
name: adlc
description: "Agentic Development Life Cycle (ADLC) orchestrator: Markdown-driven workflow (intent -> spec -> plan -> eval) with deterministic/probabilistic gates, pre-commit guards, zero-token autonomous loop watcher, multi-channel HITL notifications (macOS, Telegram, Discord), and automated ADR distillation."
risk: unknown
source: user
date_added: "2026-11-15"
---

# Agentic Development Life Cycle (ADLC) Skill (v0.2.0)

This skill guides AI agents through the **Markdown-driven ADLC lifecycle** and automates quality, safety, autonomous monitoring, and artifact lifecycle management:

$$\text{adlc/intent.md} \longrightarrow \text{adlc/spec.md} \ \& \ \text{context\_layer.md} \longrightarrow \text{adlc/plan.md} \longrightarrow \text{adlc/eval\_harness.md}$$

---

## When to Use
- Starting any new Greenfield project or module.
- Introducing a new feature or complex refactoring to a Brownfield codebase (such as `FonTokMai-Android`, `FonTokMai-iOS`, `FonTokMai-Docs`).
- Planning architecture changes before modifying code.
- Preventing AI agents from hallucinating, breaking existing contracts, or bypassing human approval gates.

---

## The 4-Stage ADLC Protocol

### Stage 1: Intent & Problem Statement (`adlc/intent.md`)
1. **Input:** Business problem, target users, and whether the project is Greenfield or Brownfield.
2. **Clarification Gate:** If anything is underspecified, ask **3-5 targeted clarification questions** before finalizing.
3. **Negative Constraints:** Explicitly define what the agent **MUST NOT TOUCH** (e.g. database schemas, existing public APIs, core radar processing engines).
4. **Sign-off:** Wait for human approval of `intent.md` before proceeding.

### Stage 2: Technical Specification & Context Layer (`adlc/spec.md` + `adlc/context_layer.md`)
1. **User Stories & Acceptance Criteria:** In Gherkin syntax (`Given-When-Then`).
2. **Boundary Separation:**
   - **Deterministic SDLC:** Pure code, algorithms, DB schemas, 100% Pass/Fail unit tests.
   - **Probabilistic ADLC:** AI model calls, contextual summaries, prompt templates, fallback circuit breakers.
3. **Context Layer (`context_layer.md`):**
   - Tool inventory with explicit permissions (Read vs Write).
   - Grounding knowledge base & Context Drift prevention (TTL rules).
   - Token & latency budget caps.

### Stage 3: Step-by-Step Plan with Human Checkpoint (`adlc/plan.md`)
1. **Atomic Tasks:** Granular tasks grouped by TDD Red -> Core Green -> AI Integration -> Polish.
2. **Impact & Risk Analysis:** Breaking changes and rollback strategy (Feature flag / Git revert).
3. **Parallel Sub-agent Allocation:** Decouple deterministic tasks from evaluation/prompt engineering.
4. **MANDATORY GATE:** **DO NOT WRITE IMPLEMENTATION CODE** until the user explicitly responds with approval (e.g. *"อนุมัติแผน เริ่มเขียนโค้ดตาม plan.md ได้"*).
5. **Git Pre-commit Guard:** Run `adlc guard` to enforce that unapproved code or protected files are blocked from commits.

### Stage 4: Evaluation Harness (`adlc/eval_harness.md`)
1. **Deterministic Tests:** Unit & integration test commands (must pass 100%).
2. **Probabilistic Evaluation Suite:** At least 10 realistic test scenarios & edge cases.
   - Measure Context Grounding ($\ge 90\%$) and Hallucination Rate ($0\%$).
   - Enforce Token Economics & Latency (p95 threshold).
3. **Automated Evaluation Runner:** Execute `adlc eval --output eval-report.json` to verify passing score for CI/CD.

---

## Autonomous Watcher & Multi-Channel HITL Notifications (`adlc loop`)

To avoid polling or terminal-gluing during long-running tasks:
1. **Zero-Token Heartbeat:** Run `adlc loop [--interval <sec>]` (default: 30s) in a separate terminal or background daemon. It monitors artifact state changes using zero LLM tokens.
2. **Multi-Channel Alerts:** Automatically fires native macOS alerts (`osascript` + sound chime) and dispatches webhooks to Telegram (`TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID`) or Discord (`DISCORD_WEBHOOK_URL`) configured via `.env`.
3. **Transition Events Detected:**
   - `GATE_PENDING`: Notifies when human approval is required on Stage 1, Stage 3, or Stage 4.
   - `GATE_APPROVED`: Notifies immediately when human lead signs off `[x] Checkpoint`.
   - `TASK_PROGRESS`: Tracks individual checklist progression (e.g., `3/5 tasks completed, 60%`).
4. **Agent Usage Guidelines:**
   - Test channels: `adlc loop --test-notify`
   - Single-pass state check: `adlc loop --once`
   - When pausing at Stage 3 (`plan.md`), remind the user: *"You can run `adlc loop` to receive a desktop/Telegram notification when next steps are needed."*

---

## Parallel Sub-Agent Swarm Orchestration

When coordinating complex features, orchestrate parallel sub-agents according to the following roles:

```
                          ┌───────────────────────────┐
                          │   ADLC Coordinator Agent  │
                          └─────────────┬─────────────┘
                                        │
      ┌──────────────────┬──────────────┴───────────────┬──────────────────┐
      ▼                  ▼                              ▼                  ▼
┌───────────┐      ┌───────────┐                  ┌───────────┐      ┌───────────┐
│ Architect │      │  TDD Red  │                  │ Core Dev  │      │ QA & Eval │
│ Sub-agent │      │ Sub-agent │                  │ Sub-agent │      │ Sub-agent │
└─────┬─────┘      └─────┬─────┘                  └─────┬─────┘      └─────┬─────┘
      │                  │                              │                  │
   Drafts             Generates                      Implements          Runs eval
 spec & ctx         failing tests                   clean logic          scenarios
```

1. **Architect Sub-agent:** Owns `adlc/spec.md` and `context_layer.md`.
2. **Reviewer Sub-agent (`adlc-doc-reviewer`):** Adversarial critique of `plan.md` in `.worktrees/<branch>/adlc/review.md`.
3. **TDD Red Sub-agent:** Writes unit tests according to spec; confirms failure.
4. **Core Dev Sub-agent:** Implements deterministic code to pass tests.
5. **QA & Eval Sub-agent:** Executes `adlc eval` across all 10 probabilistic scenarios.

---

## Git Worktree Isolation (`adlc worktree`)

To safely isolate concurrent tasks and sub-agent pipelines without dirty tree collisions:
- Create isolated workspace: `adlc worktree create feat/my-task --base staging`
- Inspect all worktrees and ADLC artifact states: `adlc worktree list`
- Clean finished worktrees: `adlc worktree clean feat/my-task` or `adlc worktree clean --all`
- All worktrees reside under `.worktrees/` which is automatically added to `.gitignore`.

---

## Artifact Lifecycle & Knowledge Distillation (`ai_agent_artifact_lifecycle.md`)

1. **Ephemeral Working Memory:** The `adlc/` artifacts serve as active working memory during development.
2. **MR Description Export:** Run `adlc export-mr --output mr_description.md` to prepare GitLab/GitHub MR bodies without polluting Git history.
3. **Automatic ADR Distillation:** Once merged, run `adlc distill --target docs/adr` to distill the decisions and consequences into a permanent Architecture Decision Record.
