# Changelog

All notable changes to the ADLC Toolkit project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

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
