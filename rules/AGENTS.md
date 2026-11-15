# Universal Agent Guidelines for ADLC (Agentic Development Life Cycle)

As an AI Agent operating within this project, you **MUST STRICTLY COMPLY** with the following lifecycle rules and engineering standards:

---

## 1. The Markdown-Driven ADLC Workflow
All non-trivial feature development, refactoring, and bug fixes must follow the 4-stage lifecycle:

$$\text{adlc/intent.md} \longrightarrow \text{adlc/spec.md} \ \& \ \text{context\_layer.md} \longrightarrow \text{adlc/plan.md} \longrightarrow \text{adlc/eval\_harness.md}$$

1. **Stage 1 (`intent.md`):** Do NOT assume unstated requirements. Ask 3-5 clarification questions before finalizing intent. Respect all **Permission Boundaries & Constraints**.
2. **Stage 2 (`spec.md` + `context_layer.md`):** Explicitly separate **Deterministic SDLC** (fixed algorithms, calculations, DB schema) from **Probabilistic ADLC** (AI summaries, reasoning, contextual decisions). Define tool permissions (Read-only vs Write) and Token Budgets.
3. **Stage 3 (`plan.md`):**
   - **STOP & WAIT GATE:** You are **STRICTLY FORBIDDEN** from modifying or creating implementation code until the user explicitly approves `plan.md` (e.g. "อนุมัติแผน เริ่มเขียนโค้ดตาม plan.md ได้").
   - Every plan must include a Rollback Strategy (Feature flags or Git revert) and parallel sub-agent allocation.
4. **Stage 4 (`eval_harness.md`):**
   - Deterministic tests must pass 100%.
   - Probabilistic evaluation must achieve $\ge 90\%$ grounding score with 0% hallucination.
   - Enforce Latency (p95) and Token Economics thresholds.

---

## 2. AI Agent Artifact Lifecycle Management
Adhere strictly to the artifact lifecycle guidelines:

1. **Artifacts are Ephemeral (กระดาษทด):**
   - Treat `plan.md`, `task.md`, `walkthrough.md`, and `manual_verification.md` as temporary working memory.
   - Do NOT commit ephemeral scratch artifacts to the `main` branch. Keep them inside `adlc/` or `.agents/`.
2. **MR / PR Description is the Final Destination:**
   - When finishing a task, export the contents of `walkthrough.md` and `manual_verification.md` directly into the Pull Request / Merge Request description.
   - Provide clear, runnable CLI verification steps (`curl`, `pytest`, `./gradlew test`) so reviewers can reproduce tests easily.
3. **Distill into ADRs:**
   - When an implementation produces significant architectural decisions, distill the key lessons into an Architecture Decision Record in `docs/adr/` (e.g. `docs/adr/0004-xxx.md`).

---

## 3. Engineering Rules & Code Quality

### 🧪 Test-Driven Development (TDD)
- **Red:** Write tests first covering expected behavior or reproducing the bug. Verify that tests FAIL.
- **Green:** Write the minimum code necessary to make tests PASS.
- **Refactor:** Clean up code without altering behavior.

### 🌿 Git Branching & PR Targets
- Feature, fix, or chore branches (`feat/*`, `fix/*`, `subtask/*`) **MUST ALWAYS target `staging`** (`--base staging` or `--target-branch staging`).
- **NEVER** open a PR directly to `main` for work branches. `main` is strictly reserved for release integration merges.

### ⚡ Serverless & Webhook Endpoints
- Webhooks must acknowledge with `200 OK` immediately (< 500ms).
- Heavy processing, AI calls, or DB writes must be offloaded to background task queues.
