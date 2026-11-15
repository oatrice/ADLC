---
name: adlc
description: "Agentic Development Life Cycle (ADLC) orchestrator: Markdown-driven workflow (intent -> spec -> plan -> eval) with deterministic/probabilistic gates and human-in-the-loop checkpoints."
risk: unknown
source: user
date_added: "2026-11-15"
---

# Agentic Development Life Cycle (ADLC) Skill

This skill guides AI agents through the **Markdown-driven ADLC lifecycle**:

$$\text{adlc/intent.md} \longrightarrow \text{adlc/spec.md} \ \& \ \text{context\_layer.md} \longrightarrow \text{adlc/plan.md} \longrightarrow \text{adlc/eval\_harness.md}$$

## When to Use
- Starting any new Greenfield project or module.
- Introducing a new feature or complex refactoring to a Brownfield codebase (such as `FonTokMai`, `FonTokMai-Android`, `FonTokMai-iOS`).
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

### Stage 4: Evaluation Harness (`adlc/eval_harness.md`)
1. **Deterministic Tests:** Unit & integration test commands (must pass 100%).
2. **Probabilistic Evaluation Suite:** At least 10 realistic test scenarios & edge cases.
   - Measure Context Grounding ($\ge 90\%$) and Hallucination Rate ($0\%$).
   - Enforce Token Economics & Latency (p95 threshold).
3. **Automated Continuous Eval Script:** Ready for integration with CI/CD.

---

## Integration with Artifact Lifecycle (`ai_agent_artifact_lifecycle.md`)
1. **Ephemeral Working Memory:** The `adlc/` artifacts serve as active working memory.
2. **Merge Request Destination:** When completing a task, copy the contents of `walkthrough.md` and `manual_verification.md` directly into the Pull Request / Merge Request description.
3. **Architecture Decision Records (ADRs):** Distill permanent architectural choices into `docs/adr/`.
