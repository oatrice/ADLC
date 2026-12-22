# Changelog

All notable changes to the ADLC Toolkit project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added
- `adlc done-check`: verifies an agent's done claim against repository state (claimed vs changed diff, mapped test commands, head pipeline via `glab`, base-branch divergence). Verdict precedence `fail > inconclusive > pass`, `--mode shadow` for a trial rollout, `ADLC_DONE_CHECK=off` kill switch, JSON report (`adlc.verify/1`), and an in-place issue comment with `--comment`. Configuration via `.adlc/verify.json` (`testMap`, `defaultCommand`, `timeoutMs`).
- `tests/verify.test.js`: coverage for diff claims, test/pipeline status mapping, verdict precedence, shadow mode, kill switch, JSON schema, and fail-closed checker exceptions.
- `docs/playbooks/verify-done-claims.md` and `skills/adlc-done-check/SKILL.md`: pass/fail/inconclusive examples and when-to-run guidance for reviewers and worker loops.
- `adlc worktree`: isolated Git worktree manager (`list` | `create` | `clean`) so parallel agent pipelines do not share branches, `adlc/` artifacts, or the Git index. Registers `.worktrees/` in `.gitignore` automatically and reports per-worktree document status (`spec.md`, `plan.md`, `review.md`).
- `skills/adlc-doc-reviewer/SKILL.md`: adversarial system-architect sub-agent skill that audits `intent.md`, `spec.md`, and `plan.md` in an isolated worktree, writes `adlc/review.md`, and ticks `- [x] **Reviewed by AI Architect**` only when the plan passes.
- `prompts/05_worktree_subagent_review_prompt.md`: ready-to-use dispatch prompt for the reviewer sub-agent.
- `tests/worktree.test.js`: coverage for worktree listing/parsing, create/cleanup, and review-gate verification.

## [0.2.0] - 2026-11-16

### Added
- `adlc guard`: Pre-commit safety engine preventing premature code changes without human approval and blocking modifications to strict DO NOT TOUCH zones.
- `adlc install-hooks`: Automated installation of Git pre-commit hooks for ADLC protection.
- `adlc distill`: Automated synthesizer transforming completed ADLC artifacts into permanent Architecture Decision Records (ADR in `docs/adr/`).
- `adlc eval`: Executable test runner and reporting engine for Probabilistic Evaluation Scenarios with Grounding and Hallucination thresholds.
- CI/CD automation templates: `.gitlab-ci-adlc.yml` (GitLab CI) and `github-actions-adlc.yml` (GitHub Actions).
- Parallel Sub-agent Swarm Orchestration patterns in `SKILL.md`.

## [0.1.0] - 2026-11-15

### Added
- Core 4-stage ADLC templates: `intent.template.md`, `spec.template.md`, `context_layer.template.md`, `plan.template.md`, and `eval_harness.template.md`.
- Comprehensive Prompt Library (`prompts/01` to `04`) with usage guidelines.
- Universal and IDE-specific Agent rule configurations: `rules/AGENTS.md`, `rules/CLAUDE.md`, `rules/.cursorrules`, and `rules/.windsurfrules`.
- Built-in zero-dependency Node.js CLI tool `bin/adlc` with `init`, `status`, `export-mr`, and `prompts` commands.
- Real-world Brownfield case study for `FonTokMai` (Android On-device nowcast architecture, ADR-0004 distillation).
- Greenfield case study for `RainWise` (Serverless Fast Webhook architecture with evaluation harness).
- Antigravity native skill `skills/adlc/SKILL.md` installed globally into `~/.gemini/antigravity-cli/skills/adlc/`.
- MR Description export helper script `scripts/export-mr-description.sh` supporting `ai_agent_artifact_lifecycle.md`.
