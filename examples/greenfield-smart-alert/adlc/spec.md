# ADLC Stage 2: Technical & Product Specification (`spec.md`)

> **Project:** RainWise Microservice  
> **Status:** Approved  
> **Source Intent:** `intent.md` (Approved)  

---

## 1. User Stories & Acceptance Criteria

```gherkin
Scenario: Webhook Fast Acknowledgment
  Given a incoming webhook request from Telegram / LINE
  When the HTTP POST /webhook/rainwise is received
  Then the endpoint returns HTTP 200 OK within 200 ms
  And enqueues a background job to Cloud Tasks / PubSub.

Scenario: Daily Rain Advice Delivery
  Given the forecast predicts > 60% probability of precipitation at 14:00
  When the background worker evaluates the weather model
  Then it generates an advice: "ช่วงบ่ายสองโมงมีโอกาสฝนตกหนัก แนะนำให้เก็บผ้าที่ตากไว้ก่อนเที่ยงและพกร่มติดตัว"
  And sends the notification to the subscriber.
```

---

## 2. System Architecture

```
[User Webhook Trigger]
         │
         ▼ (< 200ms Fast Acknowledgment)
[Fastify / Express API Gateway] ────► Returns 200 OK
         │
         ▼ (Async Offload)
[Cloud Tasks / BullMQ Worker]
         │
         ├───► [Deterministic Weather Fetcher & Cache Check]
         │
         └───► [Gemini 2.5 Flash / SLM Advice Synthesizer]
                         │
                         ▼
             [LINE / Telegram Messaging API]
```

---

## 3. Boundary Separation (SDLC vs ADLC)
- **Deterministic SDLC:** Webhook routing, signature verification, queue push, weather JSON parsing.
- **Probabilistic ADLC:** คำแนะนำ Actionable Advice ตามกิจกรรมผู้ใช้ (ตากผ้า/ล้างรถ/พกร่ม).

---

## 4. Human Sign-off
- [x] **Approved by System Architect** (2026-11-15)
