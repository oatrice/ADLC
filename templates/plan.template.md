# ADLC Stage 3: Step-by-Step Execution Plan (`plan.md`)

> **Status:** Draft | Pending Human Approval | Approved (Ready to Code) | Completed  
> **Source Documents:** `intent.md` (Approved), `spec.md` (Approved), `context_layer.md` (Approved)  
> **Target Branch / Integration Base:** `staging` (ตามกฎห้ามแตก PR เข้า main โดยตรง)  
> **Estimated Execution Time:** [เช่น 2 ชั่วโมง]  
> **Execution Mode:** Human-in-the-loop strictly enforced  

> [!IMPORTANT]
> **GATEKEEPER RULE:** AI Agent ต้องหยุดรอการอนุมัติไฟล์นี้จากมนุษย์อย่างเป็นทางการ ห้ามเริ่มสร้างหรือแก้ไขไฟล์โค้ดใดๆ จนกว่าจะมีคำสั่งอนุมัติจากผู้ใช้

---

## 1. Step-by-Step Tasks & Affected Files
*ลำดับขั้นตอนการสร้างหรือแก้ไขไฟล์อย่างละเอียด พร้อมระบุพาธไฟล์ที่ชัดเจน*

### Phase 1: Environment & Test Preparation (TDD Red Gate)
- [ ] **Task 1.1:** สร้างไฟล์ทดสอบ Unit / Evaluation Test ที่ครอบคลุมเงื่อนไขใน `spec.md`
  - *Files Affected:* `tests/test_nowcast_service.py` (หรือ `src/test/java/...`)
  - *Expected Outcome:* รันเทสแล้วพบว่า Fail ตามคาด (TDD Red Phase)

### Phase 2: Core Deterministic Implementation (SDLC Green Gate)
- [ ] **Task 2.1:** สร้าง/แก้ไข Data Model และ Schema
  - *Files Affected:* `src/models/nowcast.py`
  - *Details:* นิยาม Entity ตรงตาม Data Contract ใน `spec.md`
- [ ] **Task 2.2:** พัฒนาส่วน Deterministic Engine (การคำนวณระยะทางและความน่าจะเป็น)
  - *Files Affected:* `src/services/radar_engine.py`
  - *Details:* ไม่พึ่งพา AI ใช้ Pure Code เพื่อความแม่นยำ 100%

### Phase 3: Probabilistic / AI Context Integration (ADLC Gate)
- [ ] **Task 3.1:** เชื่อมต่อ Prompt Template และ Guardrail Logic
  - *Files Affected:* `src/ai/summarizer.py`
  - *Details:* ผูกกับ `context_layer.md` และจำกัด Token Output ไม่เกิน 300 tokens
- [ ] **Task 3.2:** ติดตั้ง Fallback / Circuit Breaker
  - *Files Affected:* `src/ai/circuit_breaker.py`
  - *Details:* เมื่อ AI Response เกินเวลา 3000ms ให้สลับใช้ Template ทันที

### Phase 4: Integration, Verification & Polish
- [ ] **Task 4.1:** เชื่อมโยงเข้ากับ UI หรือ Entrypoint เดิม
  - *Files Affected:* `src/ui/AlertBanner.kt`
- [ ] **Task 4.2:** รัน `eval_harness.md` ครบทั้ง Deterministic และ Probabilistic Suites

---

## 2. Risk & Impact Analysis
*การประเมินความเสี่ยง ผลกระทบต่อระบบเดิม และแผนการกู้คืน (Rollback Plan)*

### 2.1 Potential Breaking Changes & Side Effects
- **ผลกระทบต่อระบบเดิม (Impact):** [เช่น อาจมีการเพิ่มคอลัมน์ใหม่ใน SQLite ซึ่งต้องเขียน DB Migration Script ให้รองรับฐานข้อมูลเดิม]
- **ความเสี่ยงด้านประสิทธิภาพ (Performance Risk):** [เช่น การประมวลผล AI อาจดึง CPU เพิ่มขึ้น จึงต้องแยก Thread ทำงานเบื้องหลังด้วย Background Worker]

### 2.2 Rollback Strategy
- **กรณีเกิดข้อผิดพลาด:**
  1. กดยกเลิก Feature Flag: `FEATURE_AI_NOWCAST=false` ใน Configurations ทันที
  2. Git Revert: สั่ง `git revert` คอมมิตของ Task นี้ และระบบจะย้อนกลับไปใช้เวอร์ชันก่อนหน้าทันทีโดยไม่มีผลข้างเคียง

---

## 3. Parallel Sub-agent Allocation
*การแบ่งงานออกเป็นชิ้นย่อยที่สามารถสั่ง Sub-agents ทำงานคู่ขนานกันได้โดยไม่ชนกัน*

```
                 ┌────────────────────────────────┐
                 │       Coordinator Agent        │
                 └───────┬──────────────┬─────────┘
                         │              │
         ┌───────────────▼─┐          ┌─▼───────────────┐
         │ Sub-agent A:    │          │ Sub-agent B:    │
         │ Deterministic   │          │ Probabilistic   │
         │ Logic & DB      │          │ Prompt & Eval   │
         │ (TDD + Engine)  │          │ (Harness Suite) │
         └─────────────────┘          └─────────────────┘
```

- **Sub-agent A (Core Engineer):** รับผิดชอบ Task 1.1, 2.1, 2.2 (ขอบเขตเฉพาะโมดูลคำนวณและฐานข้อมูล)
- **Sub-agent B (Eval & AI Engineer):** รับผิดชอบ Task 3.1, 3.2, 4.2 (ขอบเขตสร้างชุดทดสอบจำลองและรันประเมินผล)

---

## 4. Human-in-the-loop Checkpoints (Stop & Wait Gates)
*จุดหยุดรอที่ Agent ต้องหยุดการกระทำ และรอให้มนุษย์เข้ามาตรวจสอบหลักฐานก่อนก้าวต่อไป*

- 🛑 **Checkpoint 1 (Pre-code Approval):** หยุดรอจนกว่ามนุษย์จะพิมพ์คำว่า "อนุมัติแผน เริ่มเขียนโค้ดตาม plan.md ได้"
- 🛑 **Checkpoint 2 (TDD Verification):** หยุดรอหลังเขียนเทสเสร็จ แสดงผลลัพธ์ว่าเทส Fail อย่างถูกต้องจริง ก่อนลงมือเขียน Implementation
- 🛑 **Checkpoint 3 (Eval Benchmark Review):** หยุดรอหลังสร้างโค้ดเสร็จและรันชุดทดสอบ Eval ครบถ้วน เพื่อแสดงตารางคะแนน Accuracy, Token Cost, และ Latency ให้มนุษย์ตรวจก่อนรวมโค้ด (Merge)

---

## 5. Artifact Lifecycle Management (ตามมาตรฐาน Ephemeral Artifacts)
*แนวทางปฏิบัติต่อไฟล์นี้ตามกฎ AI Agent Artifact Lifecycle Management*

- [ ] ไฟล์ `plan.md` นี้ถือเป็น **Ephemeral Working Memory** (กระดาษทด)
- [ ] เมื่อพัฒนาเสร็จสิ้น ข้อมูลการทดสอบและผลลัพธ์จะถูกส่งออกไปเป็น `walkthrough.md` และ `manual_verification.md` เพื่อนำไปใส่ใน **Merge Request Description**
- [ ] หากมีการตัดสินใจเชิงสถาปัตยกรรมที่สำคัญ จะต้องสกัดลงเป็น **Architecture Decision Record (ADR)** ลงใน `docs/adr/` ก่อนลบไฟล์ Plan หรือจัดเก็บใน `.agents/`
