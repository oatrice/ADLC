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

---

## 4. Anti-Slop Gates (Human Ownership)

The agent must never be the source of a decision or a fact. Enforce before and during code generation:

1. **Design before prompt:** State the problem, constraints, **non-goals**, and target interface. If you cannot write this, do not generate code.
2. **Vertical slices only:** ≤ ~300 LOC of runnable, testable output per cycle. Never "generate the whole app".
3. **Explain-back:** You must be able to explain every line you merge without reopening the AI chat. If not, do not merge.
4. **Deletion rule:** Every new abstraction must answer "why not a plain function?" If it cannot, delete it.
5. **Diff budget:** Keep reviewable PRs ≤ ~400 LOC. Refactors and behavior changes go in separate PRs.
6. **Copy ownership:** Every user-facing string is human-approved. No AI-invented marketing adjectives.
7. **Blast radius:** Migrations, auth, and payments require expand-and-contract + feature flag + rollback plan **before** code is touched.
8. **No dishonest error handling:** Never swallow errors silently or add a fallback that hides failure.
9. **Tests assert behavior:** A test that only mirrors the implementation is not a test. Verify by mutation.
10. **No narrated comments:** Comments explain *why*, never restate *what* the code does.

**Banned in UI copy** (unless quoting the user): `seamlessly`, `empower`, `supercharge`, `unlock`, `effortless`, `game-changer`, `revolutionize`.

Upstream reference (ADLC toolkit repository): `docs/playbooks/anti-slop.md`.
