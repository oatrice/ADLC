# 0001. Autonomous Watcher Loop and Multi-Channel HITL Notifier

Date: 2026-11-16  
Status: Accepted  
Supersedes: None  
Source: Distilled from ADLC Lifecycle (autonomous-watcher-loop-and-multi-channel-hitl-notifier)

---

## 1. Context & Problem Statement
& Measurable Outcome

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

### Invariants & Guardrails
& Constraints (Strict Guardrails)
- 🚫 **DO NOT BREAK EXISTING COMMANDS:** `init`, `status`, `validate`, `guard`, `eval`, `distill`, `export-mr` must retain 100% backward compatibility.
- 🚫 **NO HARDCODED SECRETS:** Telegram tokens and Discord webhook URLs must be read exclusively from environment variables or local `.env`.
- 🚫 **DO NOT AUTO-APPROVE HUMAN GATES:** The loop must strictly observe `plan.md` Checkpoint 1 and NEVER forge or auto-check human approvals.

---

---

## 2. Decision & Architecture
```
[ adlc loop --interval 15 ]
          │
          ▼
   (Ticker: Every N sec) ──► Zero-Token Disk Read (adlc/*.md)
          │
          ├──► State Analysis: Compute current stage & pending gates
          │
          ├──► Transition Check: Has state changed since last tick?
          │         │
          │         ├─ No  ──► Sleep until next tick (0 cost)
          │         │
          │         └─ Yes ──► Trigger Notification Dispatcher
          │                         │
          │                         ├──► macOS: osascript notification
          │                         ├──► Telegram: Bot API sendMessage
          │                         └──► Discord: Webhook POST embed
          ▼
   [Graceful Shutdown on SIGINT]
```

---

### SDLC vs ADLC Separation
: SDLC vs ADLC Boundary

| Dimension | Deterministic SDLC Gate | Probabilistic ADLC Gate |
| :--- | :--- | :--- |
| **Watcher Engine** | File reading, interval ticker, transition detection (100% deterministic, 0 tokens) | N/A |
| **Notification Dispatch** | HTTPS requests to Telegram/Discord, macOS osascript execution | N/A |
| **Verification** | 100% Pass Unit Tests for stage detection and payload serialization | N/A |

---

---

## 3. Consequences & Operational Impact

### Risk, Rollback & Tradeoffs
- **Breaking Changes:** 0% (ฟังก์ชันเดิมทั้งหมดใน `bin/adlc` ทำงานได้เหมือนเดิม 100%)
- **Security:** ไม่มีการบันทึกหรือปริ้นต์ Token/Secret ลงใน log หรือ terminal
- **Rollback:** `git revert` คืนสภาพได้ทันที ไม่มี side effect

---

### Performance & Resource Economics
Token economics, latency guardrails, and compute bounds.

---

## 4. Artifact Provenance
- Original ADLC artifacts were verified and evaluated before distillation.
- Ephemeral test logs and scratch steps were exported to the Merge Request description.
