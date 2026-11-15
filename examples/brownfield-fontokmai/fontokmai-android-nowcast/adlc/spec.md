# ADLC Stage 2: Technical & Product Specification (`spec.md`)

> **Status:** Approved by System Architect  
> **Source Intent:** `intent.md` (Approved)  
> **Target Module:** `:app:feature:nowcast` inside `FonTokMai-Android`  
> **Last Updated:** 2026-11-15  

---

## 1. User Stories & Acceptance Criteria (Gherkin Format)

### Story: Real-time Weather Context Summary
- **As a** Commuter using FonTokMai
- **I want to** get an instant, plain-language summary of incoming rain within 30 minutes
- **So that** I can plan my travel or seek shelter immediately.

```gherkin
Scenario: Approaching Heavy Rainstorm (Happy Path)
  Given the user's location is at latitude 13.7563, longitude 100.5018
  And radar tiles show a cluster of > 40 dBZ moving towards user at 25 km/h
  When the background nowcast evaluator triggers
  Then the system computes an estimated arrival of 18 minutes
  And generates the alert: "ฝนตกหนักกำลังเคลื่อนเข้ามาจากทิศตะวันตกเฉียงใต้ คาดว่าจะเริ่มตกในอีกประมาณ 18 นาที แนะนำให้เตรียมเสื้อกันฝน"
  And displays the alert banner in under 800 ms.

Scenario: Radar Feed Unavailable (Edge Case)
  Given the device is offline or radar server responds with HTTP 503
  When the nowcast evaluator triggers
  Then the system must NOT hallucinate or produce generic guesses
  And fallback to showing: "ข้อมูลเรดาร์อยู่ระหว่างรออัปเดต"
```

---

## 2. System Architecture & Component Interaction

```
[Existing RadarTileEngine] 
         │ (ADR-0002 On-Device Extraction)
         ▼
[Deterministic Vector & dBZ Calculator]  <--- SDLC Gate (Pure Kotlin, Math)
         │  - Cluster Velocity & Direction
         │  - Distance to User (km)
         │  - ETA Calculation (minutes)
         ▼
[Weather Context Aggregator]
         │
         ├───► [Local Fallback Template Generator] (Instant, 0 ms)
         │
         └───► [SLM / Guarded Prompt Synthesizer]   <--- ADLC Gate (Contextual Summary)
                         │
                         ▼
             [NowcastAlertRepository (Room/SQLite)]
                         │
                         ▼
             [Compose NowcastCard UI]
```

---

## 3. Data Schema & Contracts

### New Table: `nowcast_alerts` (Isolated from existing tables)
```sql
CREATE TABLE IF NOT EXISTS nowcast_alerts (
    id TEXT PRIMARY KEY NOT NULL,
    timestamp_epoch_ms INTEGER NOT NULL,
    user_lat REAL NOT NULL,
    user_lon REAL NOT NULL,
    max_dbz REAL NOT NULL,
    incoming_direction_degrees REAL NOT NULL,
    eta_minutes INTEGER NOT NULL,
    summary_text_th TEXT NOT NULL,
    is_notified INTEGER NOT NULL DEFAULT 0,
    created_at INTEGER NOT NULL
);
```

---

## 4. Separation of Concerns: SDLC vs ADLC Boundary

| Dimension | Deterministic SDLC Gate | Probabilistic ADLC Gate |
| :--- | :--- | :--- |
| **Component** | `RainMovementCalculator.kt`, `NowcastAlertDao.kt` | `NowcastPromptSynthesizer.kt` |
| **Logic** | Haversine distance, dBZ thresholding, vector dot product | Natural language framing in Thai, conversational nuances |
| **Verification** | JUnit 5 unit tests with static radar matrices (Pass/Fail) | Eval Harness measuring Grounding Score, Hallucination (0%) |
| **Failure Safety** | Exceptions caught $\rightarrow$ return `Result.Failure` | Circuit breaker $\rightarrow$ switch to predefined string template |

---

## 5. Alignment with FonTokMai Engineering Standards
- **Stack:** Kotlin 2.x, Jetpack Compose, Kotlinx Coroutines, AndroidX Room.
- **Rules:** Follow Detekt static analysis rules (`detekt.yml`).
- **Git Target:** Feature branch `feat/nowcast-summary` targeting `staging`.

---

## 6. Human Sign-off
- [x] **Reviewed & Approved by System Architect**
- **Architect:** `oatrice`
- **Date:** `2026-11-15`
