# ADLC Stage 2: Technical & Product Specification (`spec.md`)

> **Status:** Approved by System Architect  
> **Source Intent:** `adlc/intent.md` (Approved)  
> **Feature:** `adlc loop` Daemon & Multi-Channel HITL Notifier  
> **Target Module:** `bin/adlc` (and `lib/notifier.js` / `lib/watcher.js`)  
> **Date:** 2026-11-16  

---

## 1. User Stories & Acceptance Criteria (Gherkin Format)

### Story 1: Autonomous Lifecycle Heartbeat
- **As a** Developer using ADLC
- **I want to** start a background watcher (`adlc loop --interval 15`)
- **So that** I don't have to repeatedly run manual status commands.

```gherkin
Scenario: Stage Approval Needed
  Given the project is at Stage 3 with adlc/plan.md awaiting human approval
  When the loop ticks and detects "PENDING HUMAN SIGN-OFF"
  Then it triggers a macOS notification: "ADLC Gate: Stage 3 (plan.md) requires your approval"
  And it dispatches a webhook to Telegram / Discord with formatted status
  And it remains in a waiting state until the checkbox is marked.

Scenario: Approval Detected
  Given the loop is waiting on Stage 3
  When the user marks "[x] Checkpoint 1 (Pre-code Approval)"
  Then the loop detects the transition on the next tick
  And sends notification: "Stage 3 Approved! Execution pipeline unblocked."
```

---

## 2. System Architecture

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

## 3. Interfaces & Notification Payloads

### 3.1 CLI Arguments
- `adlc loop [--interval <sec>] [--once] [--notify-all]`
  - `--interval <sec>`: Polling frequency (default: 30s).
  - `--once`: Run a single check and notify if pending, then exit.
  - `--test-notify`: Send a test notification to all configured channels.

### 3.2 Environment Variables (Optional Channels)
```bash
TELEGRAM_BOT_TOKEN="123456:ABC-DEF..."
TELEGRAM_CHAT_ID="987654321"
DISCORD_WEBHOOK_URL="https://discord.com/api/webhooks/..."
```

### 3.3 macOS Native Notification
```bash
osascript -e 'display notification "Stage 3 (plan.md) is waiting for human approval." with title "ADLC Gatekeeper" sound name "Glass"'
```

---

## 4. Separation of Concerns: SDLC vs ADLC Boundary

| Dimension | Deterministic SDLC Gate | Probabilistic ADLC Gate |
| :--- | :--- | :--- |
| **Watcher Engine** | File reading, interval ticker, transition detection (100% deterministic, 0 tokens) | N/A |
| **Notification Dispatch** | HTTPS requests to Telegram/Discord, macOS osascript execution | N/A |
| **Verification** | 100% Pass Unit Tests for stage detection and payload serialization | N/A |

---

## 5. Human Sign-off
- [x] **Reviewed & Approved by System Architect**
- **Architect:** `oatrice`
- **Date:** `2026-11-16`
