---
name: adlc-doc-reviewer
description: "Autonomous adversarial system architect sub-agent skill that inspects, critiques, and audits intent.md, spec.md, and plan.md across isolated Git worktrees before human lead approval."
risk: safe
source: user
date_added: "2026-11-16"
---

# ADLC Sub-Agent Architectural Doc Reviewer Skill

This skill equips AI sub-agents with an **Adversarial System Architect** persona to inspect, audit, and critique planning artifacts (`adlc/intent.md`, `adlc/spec.md`, `adlc/plan.md`) located in isolated Git worktrees (`.worktrees/<branch>/adlc/`) or repository roots.

```
┌────────────────────────────────────────────────────────┐
│  Primary Author Agent (in .worktrees/feat-xx)          │
│  Drafts intent.md, spec.md, plan.md                    │
└───────────────────────────┬────────────────────────────┘
                            │
                            ▼
┌────────────────────────────────────────────────────────┐
│  Adversarial Reviewer Sub-Agent (Fresh Context)        │
│  Audits code reality, edge cases, blast radius         │
│  Writes .worktrees/feat-xx/adlc/review.md              │
└───────────────────────────┬────────────────────────────┘
                            │
               ┌────────────┴────────────┐
               ▼                         ▼
      [REVISION_REQUIRED]           [APPROVED]
      Plan remains unchecked     Marks: - [x] **Reviewed by AI Architect**
      Author adjusts docs        Triggers: adlc verify -> Human Lead
```

---

## When to Use
- Before human lead approval at **Stage 3 Checkpoint 1** in brownfield or complex greenfield features.
- When running multiple concurrent tasks across isolated Git worktrees (`.worktrees/`).
- To eliminate author bias, sycophantic self-approval, and hallucinated codebase assumptions.
- To audit test completeness (TDD coverage of error branches, timeouts, and negative scenarios).

---

## Target Workspace Selection
The reviewer agent must operate with read access to the target worktree:
- **CLI Worktree Flag:** Pass `--target <worktree-path>` or `--worktree <worktree-path>` (e.g. `.worktrees/feat-9-worktree/`).
- **Relative Path:** If unassigned, defaults to the active working tree (`./adlc/`).
- **Isolation Boundary:** Reviewer writes only to `<worktree>/adlc/review.md` and toggles the review checkpoint in `<worktree>/adlc/plan.md`. Never mutate implementation code.

---

## 5-Pillar Adversarial Review Protocol

The reviewer executes a strict, 5-pillar audit of the planning documents against the actual codebase files:

### 1. Scope & Negative Constraint Verification
- Cross-reference `spec.md` with `intent.md`.
- Ensure none of the **DO NOT TOUCH** zones (e.g., protected database tables, public APIs, core libraries) are planned for modification.
- Flag any creeping scope that is not directly tied to the primary user story.

### 2. Codebase Reality Check
- Open and read actual source files cited in `spec.md` and `plan.md`.
- Verify method signatures, existing classes, imports, and dependencies actually exist.
- Detect invisible coupling, race conditions, or cyclic dependencies.

### 3. TDD Rigor & Test Completeness
- Verify that every proposed change includes a failing test specification (Red phase).
- Audit edge cases:
  - Network timeouts & connection drops.
  - Malformed inputs, nulls, and boundary conditions.
  - OS-specific differences (macOS vs Linux vs Windows).
  - Rate limiting and backpressure handling.

### 4. Breaking Changes & Rollback Strategy
- Audit backward compatibility: will this change break consumers of existing APIs or CLI commands?
- Verify rollback strategy: is there an explicit feature flag, environment toggle, or clean Git revert plan?

### 5. Token & Resource Economics (For AI/LLM Features)
- Verify zero-token boundaries (e.g., watcher loops and deterministics must NOT call LLMs).
- Confirm hard caps on latency (p95), max tokens, and rate limits.
- Confirm fallback circuit breakers when external APIs fail or timeout.

---

## Output Artifact: `adlc/review.md`

The sub-agent generates a structured critique at `<target>/adlc/review.md` using the following schema:

```markdown
# ADLC Architectural Review Report

- **Target Worktree:** \`<worktree-path>\`
- **Branch:** \`<branch-name>\`
- **Review Date:** YYYY-MM-DD
- **Verdict:** \`APPROVED\` | \`REVISION_REQUIRED\`

---

## 1. Executive Summary & Scorecard

| Category | Score (1-5) | Assessment |
| :--- | :---: | :--- |
| **Architecture & Modularity** | 5/5 | Clean separation of concerns |
| **Codebase Alignment** | 4/5 | Accurately references existing models |
| **TDD & Test Edge Cases** | 3/5 | Missing timeout and disconnection tests |
| **Blast Radius & Safety** | 5/5 | No DO-NOT-TOUCH boundaries touched |
| **Resource & Token Economics**| 5/5 | Zero LLM token consumption in hot path |

---

## 2. Key Strengths
- Clear separation between deterministic SDLC and probabilistic ADLC layers.
- Full compliance with zero-dependency architecture.

---

## 3. Risks, Blind Spots & Missing Edge Cases
1. **[Severity: Medium] Missing failure test for X:**
   - *Observation:* `plan.md` tests the happy path but misses connection reset during multipart payload transmission.
   - *Recommendation:* Add unit test in `tests/xxx.test.js` simulating socket timeout.

---

## 4. Required Action Items
- [ ] Add edge case test for socket timeout in `tests/xxx.test.js`.
- [ ] Explicitly specify fallback behavior when `.worktrees/` cannot be created.

---

## 5. Architectural Verdict
- **Status:** APPROVED | REVISION_REQUIRED
- **Architect Sign-off:** \`AI Architect Sub-Agent (<model-name>)\`
```

---

## Checkpoint Toggling Rules

1. **If Verdict is `APPROVED`:**
   Locate the architect review line in `<target>/adlc/plan.md` and toggle it to checked:
   ```markdown
   - [x] **Reviewed by AI Architect**
   ```
   If the checkpoint line does not exist, insert it directly above `Checkpoint 1`:
   ```markdown
   - [x] **Reviewed by AI Architect** (Verdict: APPROVED - see adlc/review.md)
   - [ ] **Checkpoint 1 (Human Lead Approval)**
   ```

2. **If Verdict is `REVISION_REQUIRED`:**
   Leave the checkpoint UNCHECKED:
   ```markdown
   - [ ] **Reviewed by AI Architect** (Verdict: REVISION_REQUIRED - see adlc/review.md)
   ```
   Notify the author agent to resolve the action items before re-triggering review.

---

## Workflow Integration with ADLC Commands

1. **Create Worktree:**
   ```bash
   adlc worktree create feat/my-task --base staging
   ```
2. **Author Agent Drafts:**
   ```bash
   cd .worktrees/feat-my-task
   adlc init
   # Draft intent.md, spec.md, plan.md
   ```
3. **Trigger Reviewer Sub-Agent:**
   The coordinator launches the sub-agent with prompt from `adlc prompts 5` targeting `.worktrees/feat-my-task`.
4. **Inspect Review Status:**
   ```bash
   adlc worktree list
   # Output: [spec✔] [plan✔] [AI Architect Approved✔]
   ```
5. **Present to Human Lead:**
   ```bash
   adlc verify --target .worktrees/feat-my-task --html --open
   ```
