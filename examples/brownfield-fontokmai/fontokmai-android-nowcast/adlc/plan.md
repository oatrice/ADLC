# ADLC Stage 3: Step-by-Step Execution Plan (`plan.md`)

> **Status:** Approved (Ready to Code)  
> **Source Documents:** `adlc/intent.md`, `adlc/spec.md`, `adlc/context_layer.md`  
> **Target Branch:** `feat/nowcast-summary` (Target base: `staging`)  
> **Human Approval Checkpoint:** [X] Approved by Lead Engineer  

---

## 1. Step-by-Step Tasks & Affected Files

### Phase 1: Test Suite & Grounding Scenarios (TDD Red)
- [x] **Task 1.1:** เขียน Unit Test ทดสอบการคำนวณเวกเตอร์ฝนและการคำนวณ ETA
  - *File:* `app/src/test/java/com/fontokmai/nowcast/RainMovementCalculatorTest.kt`
  - *Verify:* รัน `./gradlew testDebugUnitTest` แล้วตรวจสอบว่าเทส Fail ก่อนเขียนโค้ดจริง
- [x] **Task 1.2:** สร้างชุดทดสอบภาษาไทย 10 Scenarios สำหรับตรวจสอบความถูกต้องของข้อความ
  - *File:* `app/src/test/java/com/fontokmai/nowcast/NowcastPromptSynthesizerTest.kt`

### Phase 2: Core Deterministic Implementation (SDLC Green)
- [x] **Task 2.1:** สร้าง Data Entity และ Room DAO สำหรับตาราง `nowcast_alerts`
  - *Files:* `app/src/main/java/com/fontokmai/data/local/NowcastAlertEntity.kt`, `NowcastAlertDao.kt`
- [x] **Task 2.2:** พัฒนาตัวคำนวณความเร็วและทิศทางกลุ่มฝน
  - *File:* `app/src/main/java/com/fontokmai/nowcast/RainMovementCalculator.kt`
  - *Verify:* รัน Unit Test ให้ผ่าน 100% (Green Phase)

### Phase 3: AI Integration & Fallback Circuit Breaker (ADLC Gate)
- [x] **Task 3.1:** พัฒนาตัวประกอบข้อความสรุปพร้อมระบบ Fallback Template
  - *File:* `app/src/main/java/com/fontokmai/nowcast/NowcastPromptSynthesizer.kt`
  - *Verify:* ประมวลผลเสร็จใน $< 150\text{ ms}$ สำหรับ Fallback และ $< 800\text{ ms}$ สำหรับ AI Inference

### Phase 4: UI Presentation & Verification
- [x] **Task 4.1:** สร้าง Composable Card สำหรับแสดงผลสรุปบนหน้าจอเรดาร์
  - *File:* `app/src/main/java/com/fontokmai/ui/components/NowcastCard.kt`
- [x] **Task 4.2:** รันชุดประเมินผล `eval_harness.md` ครบทั้ง 10 Scenarios

---

## 2. Risk & Impact Analysis
- **ผลกระทบต่อระบบเดิม:** ต่ำมาก เนื่องจากใช้การดึงข้อมูลจากตัวคำนวณเรดาร์แบบ Read-only และแยกตารางเก็บข้อมูลอิสระ ไม่มีการดัดแปลง `fonmayang.db` เดิม
- **Rollback Strategy:** มีตัวแปร Configuration `IS_NOWCAST_ENABLED = false` หากเกิดปัญหา สามารถปิดการทำงานได้ทันทีโดยไม่ต้องปล่อยอัปเดตใหม่

---

## 3. Human-in-the-loop Checkpoints
- [x] **Checkpoint 1 (Pre-code):** แผนได้รับการอนุมัติอย่างเป็นทางการ
- [x] **Checkpoint 2 (TDD Verification):** ตรวจสอบว่าเทส Red ก่อนเริ่มเขียน Engine
- [x] **Checkpoint 3 (Eval Score Review):** ชุดทดสอบผ่านเกณฑ์ความแม่นยำ $100\%$

---

## 4. Artifact Lifecycle Notice
ผลลัพธ์ของ Walkthrough และขั้นตอน Manual Verification จะถูกสกัดและนำไปใส่ใน Merge Request Description (ไม่คอมมิตไฟล์ขยะลงใน Git repo)
