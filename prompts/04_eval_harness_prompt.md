# Prompt 4: การสร้าง `eval_harness.md` (ออกแบบชุดประเมินผลอัตโนมัติ)

> **เป้าหมาย:** ออกแบบและสร้างชุดทดสอบ 2 ชั้น ทั้งแบบดั้งเดิม (Deterministic Unit/Integration Pass/Fail) และแบบจำลองสถานการณ์วัดความแม่นยำ AI (Probabilistic Evaluation Suite) พร้อมควบคุมเพดาน Token Economics และ Latency

```markdown
อ้างอิงจาก `spec.md` และ `context_layer.md`
จงทำหน้าที่เป็น QA & Evaluation Engineer เพื่อออกแบบชุดประเมินผล (Evaluation Harness) และสร้างไฟล์ `eval_harness.md` (พร้อมโค้ดสคริปต์ทดสอบเบื้องต้น)

โดยต้องครอบคลุมการวัดผล 2 ส่วน:
1. **Deterministic Tests (SDLC Gate):** ชุดทดสอบ Unit / Integration Test แบบ Pass/Fail สำหรับโค้ดและ API พื้นฐาน ต้องผ่าน 100%
2. **Probabilistic Evaluation Suite (ADLC Gate):**
   - สร้างชุดทดสอบจำลองสถานการณ์ (Test Scenarios & Edge Cases) อย่างน้อย 10 เคส เพื่อทดสอบความแม่นยำ (Accuracy) และความสอดคล้องกับบริบท (Context Grounding)
   - กำหนดเกณฑ์วัดผลเชิงสถิติ (Quality Thresholds) เช่น ต้องได้คะแนนความถูกต้อง > 90% และไม่มีอาการหลอนข้อมูล (Zero Hallucination)
   - **Token Economics & Latency:** กำหนดเพดานค่าใช้จ่าย Token และเวลาประมวลผลสูงสุดต่อ 1 งาน (Latency p95 และ Cost per task) เพื่อไม่ให้งบบานปลายเมื่อขึ้น Production
   - **Continuous Eval Script:** ร่างสคริปต์ตัวอย่าง (เช่น Python หรือ TypeScript) สำหรับรันชุดทดสอบ Eval อัตโนมัติใน CI/CD Pipeline

จงบันทึกผลลงในไฟล์ `adlc/eval_harness.md`
```

---

### Tips การใช้งาน:
- **CI/CD Automation:** สามารถนำสคริปต์ประเมินผลในข้อ 4 ไปผูกกับ GitLab CI / GitHub Actions ก่อนการ Merge เข้าสู่ `staging`
- **Cost Guardrails:** เพดาน Token เป็นตัวป้องกันไม่ให้อัลกอริทึมวนลูปไม่รู้จบ (Infinite Loop) ใน Production
