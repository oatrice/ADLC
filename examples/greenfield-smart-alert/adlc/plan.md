# ADLC Stage 3: Step-by-Step Execution Plan (`plan.md`)

> **Status:** Approved (Ready to Code)  
> **Target Base:** `staging`  
> **Human Approval Gate:** [x] Approved  

---

## 1. Execution Steps (TDD Red -> Green -> Refactor)
- [x] **Step 1 (TDD Red):** เขียนเทสสำหรับ Webhook Fast Acknowledgment ตรวจสอบว่าต้องคืนค่า 200 ภายใน 200ms
  - *File:* `tests/webhook.test.ts`
- [x] **Step 2 (SDLC Green):** สร้าง Express/Fastify Webhook Handler พร้อมเชื่อมต่อคิว Cloud Tasks
  - *File:* `src/routes/webhook.ts`, `src/services/queue.ts`
- [x] **Step 3 (ADLC Gate):** สร้าง Prompt Synthesizer สำหรับสร้างคำแนะนำ Actionable Advice
  - *File:* `src/services/adviceSynthesizer.ts`
- [x] **Step 4 (Eval & Polish):** รัน `eval_harness.md` ครบ 10 scenarios

---

## 2. Risk & Impact Analysis
- **Webhook Timeout Risk:** ลดความเสี่ยงเป็นศูนย์ด้วยการ Offload เข้าคิวทันที (ตอบ 200 OK ก่อนเริ่มทำงานหนัก)
- **Rollback:** สั่ง Deploy เวอร์ชันก่อนหน้าผ่าน Cloud Run Revision Traffic Splitting ได้ใน 1 วินาที
