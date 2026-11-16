# ADLC Stage 1: Intent Document (`intent.md`)

> **Status:** Approved by Human Lead  
> **Project Type:** Brownfield  
> **Target System / Repo:** `ADLC-Toolkit` (`bin/adlc`)  
> **Feature:** Issue #1 - Autonomous Local Watcher & Telegram/Discord HITL Notifier  
> **Owner:** oatrice  
> **Date:** 2026-11-16  

---

## 1. Problem Statement & Measurable Outcome

### 1.1 The Core Problem
- Developers using ADLC must manually check terminal status to know when a stage needs approval.
- Waiting for approvals creates friction and breaks agent workflow momentum.
- Need a zero-token local watcher (`adlc loop`) that monitors stages and notifies developers via macOS native alerts and chat apps (Telegram/Discord) when human action is needed.

### 1.2 Target Outcomes & Success Metrics
- **Zero Token Waste:** Heartbeat loop uses zero LLM tokens when idle.
- **Notification Latency:** macOS notification delivered in $< 500\text{ ms}$; Webhooks dispatched in $< 1,500\text{ ms}$.
- **Safe HITL Gating:** Execution automatically pauses at Stage 1, Stage 3, and Stage 4 until human sign-off `[x]` is detected.

### 1.3 Target Audience
- Developers running ADLC pipelines locally and wanting mobile/desktop awareness.

---

## 2. Context & Business Rules
- [x] **Rule 1 (Zero-Token Heartbeat):** File polling and status inspection must be pure I/O script execution without calling LLM APIs.
- [x] **Rule 2 (Dual Notification Channels):** Support macOS native notifications (`osascript`) with fallback, plus Telegram (`TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID`) and Discord (`DISCORD_WEBHOOK_URL`).
- [x] **Rule 3 (Graceful Lifecycle):** Support clean shutdown (`Ctrl+C` / `SIGINT`) and configurable tick interval (`--interval <seconds>`, default: 30s).

---

## 3. Permission Boundaries & Constraints (Strict Guardrails)
- 🚫 **DO NOT BREAK EXISTING COMMANDS:** `init`, `status`, `validate`, `guard`, `eval`, `distill`, `export-mr` must retain 100% backward compatibility.
- 🚫 **NO HARDCODED SECRETS:** Telegram tokens and Discord webhook URLs must be read exclusively from environment variables or local `.env`.
- 🚫 **DO NOT AUTO-APPROVE HUMAN GATES:** The loop must strictly observe `plan.md` Checkpoint 1 and NEVER forge or auto-check human approvals.

---

## 4. Evidence for Next Step
- [x] Clear scope defined for Issue #1
- [x] Invariants and negative constraints verified
- [x] Ready to proceed to `spec.md`

---

## 5. Human Sign-off
- [x] **Reviewed & Approved by Human Lead**
- **Reviewer:** `oatrice`
- **Date:** `2026-11-16`
