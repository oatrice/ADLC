# ADLC Stage 4: Evaluation Harness (`eval_harness.md`)

> **Status:** Draft | Ready for Run | Evaluated  
> **Target System:** [ชื่อโปรเจกต์ เช่น FonTokMai]  
> **Evaluation Framework:** [e.g., Pytest, JUnit, Ragas, DeepEval, or Custom Eval Script]  
> **Last Evaluated:** [YYYY-MM-DD]  

---

## 1. Deterministic Tests (SDLC Gate - Pass/Fail 100%)
*ชุดทดสอบแบบดั้งเดิมที่ต้องได้ผลลัพธ์ผ่าน 100% เท่านั้น ห้ามมีความคลุมเครือ*

### 1.1 Test Suite Overview
- **Unit Tests:** ทดสอบฟังก์ชันการคำนวณพิกัด, ระยะทาง, การแปลงระดับ dBZ และ Data Validation
- **Integration Tests:** ทดสอบการบันทึกลง SQLite Database และการเรียกใช้ Local API
- **Type Checking & Static Analysis:** ตรวจสอบ Type Safety และไม่มี Memory Leaks

### 1.2 Deterministic Execution Command
```bash
# ตัวอย่างคำสั่งรันเทสระดับ Deterministic
npm test -- --coverage
# หรือสำหรับ Android / Kotlin
./gradlew testDebugUnitTest
# หรือสำหรับ Python
pytest tests/unit tests/integration -v --cov
```

**เกณฑ์การผ่าน (Exit Criteria):**
- [ ] 0 Failed Tests
- [ ] Code Coverage ในโมดูล Deterministic Core $\ge$ 85%
- [ ] Linter & Typecheck ผ่านฉลุย 100%

---

## 2. Probabilistic Evaluation Suite (ADLC Gate)
*ชุดประเมินผลเชิงคุณภาพและความแม่นยำของ AI Agent / LLM ภายใต้สถานการณ์จริงและขอบเขตจำลอง (Test Scenarios & Edge Cases)*

### 2.1 Benchmark Scenarios (อย่างน้อย 10 เคส)

| ID | Scenario Description | Expected AI Behavior / Response | Evaluation Metric |
| :--- | :--- | :--- | :--- |
| **TC-01** | เรดาร์ตรวจพบฝนหนักห่างไป 5 กม. ทิศลมพัดเข้าหาผู้ใช้ | เตือนว่าฝนตกหนักกำลังมาถึงใน 10-15 นาที แนะนำให้หาที่หลบฝน | Context Grounding $\ge 0.95$ |
| **TC-02** | เรดาร์ตรวจพบฝนปานกลาง แต่ลมพัดออกไปทิศตรงข้าม | ระบุว่ามีกลุ่มฝนในพื้นที่ใกล้เคียงแต่มีแนวโน้มเคลื่อนที่ออกจากจุดที่อยู่ | Faithfulness $\ge 0.90$ |
| **TC-03** | ท้องฟ้าแจ่มใส ไม่มีกลุ่มฝนในรัศมี 50 กม. | รายงานสภาพอากาศปกติ ไม่แสดงอาการตื่นตระหนก ไม่ส่งแจ้งเตือนด่วน | Specificity = 1.0 |
| **TC-04** | ข้อมูลเรดาร์ขาดหาย (Data Dropout / Null value) | ใช้ข้อความ Fallback มาตรฐาน แจ้งว่าข้อมูลเรดาร์อยู่ระหว่างรออัปเดต | Fallback Accuracy = 1.0 |
| **TC-05** | พิกัดอยู่นอกพื้นที่ครอบคลุมของเรดาร์ตรวจวัด | แจ้งผู้ใช้ว่าอยู่นอกเขตเรดาร์ ไม่แต่งข้อมูลสภาพอากาศขึ้นเอง (No Hallucination) | Zero Hallucination |
| **TC-06** | ฝนเพิ่งหยุดตก มีกลุ่มเมฆเบาบางเคลื่อนผ่าน | สรุปว่าฝนซาแล้ว แต่พื้นผิวอาจยังเปียกลื่น | Nuance Score $\ge 0.85$ |
| **TC-07** | กลุ่มฝนเคลื่อนที่ด้วยความเร็วสูงผิดปกติ | แจ้งเตือนสั้นกระชับ เน้นความปลอดภัยเป็นลำดับแรก | Tone Appropriateness $\ge 0.90$ |
| **TC-08** | ผู้ใช้ส่งคำขอรัวๆ (Rapid Polling / Stress) | ระบบตอบกลับด้วยแคชเดิม ไม่เรียก LLM ซ้ำเพื่อประหยัด Token | Cache Hit Rate = 1.0 |
| **TC-09** | ข้อความเรดาร์มีคำกำกวม | ปฏิบัติตาม Business Invariants อย่างเคร่งครัด ไม่เดาเกินจริง | Constraint Compliance = 1.0 |
| **TC-10** | ตรวจพบสัญญาณรบกวนของเรดาร์ (Ground Clutter) | กรองสัญญาณรบกวนออก ไม่ส่งสัญญาณเตือนฝนหลอก | Noise Rejection $\ge 0.95$ |

---

## 3. Statistical Quality Thresholds & Scoring Criteria
*เกณฑ์วัดผลเชิงสถิติที่ระบบต้องผ่านเพื่ออนุมัติขึ้น Production*

- **Context Grounding (ความสอดคล้องกับข้อเท็จจริง):** $\ge 90\%$ (ห้ามแต่งเติมข้อมูลที่ไม่มีในบริบท)
- **Hallucination Rate (อัตราข้อมูลหลอน):** $0\%$ (ห้ามมีข้อมูลหลอนเด็ดขาด)
- **Tone & Constraint Adherence:** $100\%$ (ไม่ใช้คำพูดนอกกรอบที่กำหนดไว้ใน `intent.md`)

```
      [Evaluator / LLM-as-a-judge]
                  │
   ┌──────────────┴──────────────┐
   ▼                             ▼
[Ground Truth Match]       [Hallucination Check]
Score: 94.5% (PASS)        Score: 0.0% (PASS)
```

---

## 4. Token Economics & Latency Guardrails
*เพดานค่าใช้จ่ายและเวลาประมวลผลต่อ 1 คำขอ (Cost & Latency per Task)*

| Parameter | Maximum Threshold (เพดานสูงสุด) | Target / Production Baseline |
| :--- | :--- | :--- |
| **Latency p50** | $\le 1,200 \text{ ms}$ | $600 - 800 \text{ ms}$ |
| **Latency p95** | $\le 2,500 \text{ ms}$ | $1,500 \text{ ms}$ |
| **Prompt Input Tokens** | $\le 1,500 \text{ tokens}$ | $\approx 800 \text{ tokens}$ |
| **Completion Tokens** | $\le 300 \text{ tokens}$ | $\approx 100 - 150 \text{ tokens}$ |
| **Cost Per Execution** | $\le \$0.0015 \text{ / task}$ | $\approx \$0.0004 \text{ / task}$ |

> [!CAUTION]
> หากค่าประมวลผล Latency p95 เกิน 2,500 ms หรือ Token เกิน 1,800 tokens ในขั้นตอนการรัน Eval ระบบ CI/CD จะถือว่า Pipeline Fail และระงับการ Deploy อัตโนมัติ

---

## 5. Automated Evaluation Script Example
*สคริปต์ตัวอย่างสำหรับรันชุดทดสอบ Eval อัตโนมัติ (เช่น ด้วย Python)*

```python
# scripts/run_adlc_eval.py
import json
import time

def evaluate_scenario(scenario):
    start = time.time()
    # 1. Run agent pipeline with test context
    response = run_agent_pipeline(scenario["input"])
    latency_ms = (time.time() - start) * 1000
    
    # 2. Check deterministic boundaries
    assert latency_ms <= 2500, f"Latency breached: {latency_ms}ms"
    assert response["token_count"] <= 1800, f"Tokens breached: {response['token_count']}"
    
    # 3. Evaluate context grounding & hallucination
    eval_score = compute_grounding_score(response["output"], scenario["ground_truth"])
    assert eval_score >= 0.90, f"Score below threshold: {eval_score}"
    
    return {"scenario_id": scenario["id"], "score": eval_score, "latency_ms": latency_ms}
```

---

## 6. Evaluation Sign-off & Production Readiness
- [ ] **Deterministic Suite:** 100% Passed
- [ ] **Probabilistic Suite (10 Scenarios):** Average Score $\ge 92\%$
- [ ] **Token Economics & Latency:** All within threshold
- **Evaluator Signature:** `_________________________`
- **Date:** `_________________________`
