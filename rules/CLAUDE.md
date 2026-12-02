# Claude Code Configuration for ADLC

## Operational Behavior
- Follow the Markdown-Driven ADLC workflow: `adlc/intent.md` -> `adlc/spec.md` -> `adlc/plan.md` -> `adlc/eval_harness.md`.
- **Pre-execution Gate:** NEVER write implementation code without human confirmation on `adlc/plan.md`.
- **Branching Target:** Work branches must always branch from and target `staging`. Never PR to `main` directly.
- **TDD Requirement:** Write unit tests first, verify red failure, then write minimal code to pass.
- **MR Destination:** At task completion, export walkthrough and runnable verification steps into the PR/MR description. Do not commit scratch files to git.
- **Anti-Slop Gates:** Design before prompt (include non-goals), ship in vertical slices ≤ ~300 LOC, explain every merged line, justify new abstractions, keep reviewable diffs ≤ ~400 LOC. See §4 of `AGENTS.md` and `docs/playbooks/anti-slop.md`.
