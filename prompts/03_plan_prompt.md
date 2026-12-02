# Prompt 3: การสร้าง `plan.md` (วางแผนการลงมือทำแบบโปร่งใสก่อนเขียนโค้ด)

> **เป้าหมาย:** ป้องกันไม่ให้ AI เริ่มเขียนโค้ดมั่วหรือกระทบระบบเดิม (โดยเฉพาะโปรเจกต์เดิมแบบ Brownfield) โดยบังคับสร้างแผนงานที่มีจุดหยุดรอ (Human-in-the-loop Gate) ให้มนุษย์อนุมัติก่อนลงมือแก้ไขไฟล์ใดๆ

```markdown
จากข้อมูลใน `intent.md` และ `spec.md` [และโค้ดใน Repository ปัจจุบัน - กรณีโปรเจกต์เดิม]
จงสร้างไฟล์ `plan.md` เพื่อวางแผนการลงมือทำ (Execution Plan) โดย **ห้ามลงมือแก้ไขโค้ดจริงจนกว่าฉันจะอนุมัติแผนนี้**

ใน `plan.md` ต้องระบุรายละเอียดดังนี้:
1. **Step-by-Step Tasks:** ลำดับขั้นตอนการสร้าง/แก้ไขไฟล์ พร้อมระบุชื่อไฟล์ที่จะกระทบทั้งหมด (เรียงตามลำดับ TDD Red -> SDLC Core Green -> ADLC AI Integration -> Polish)
2. **Risk & Impact Analysis:** วิเคราะห์ความเสี่ยงและผลกระทบต่อระบบเดิม (Breaking Changes) รวมถึงแผนการ Rollback (Feature Flag หรือ Git Revert) หากเกิดข้อผิดพลาด
3. **Parallel Sub-agent Allocation:** แบ่งงานส่วนที่สามารถรันคู่ขนานกันได้ (เช่น ส่วนเขียนโค้ดคำนวณ, ส่วนเขียน Unit Test, ส่วนสร้างชุดประเมินผล Eval)
4. **Human-in-the-loop & Review Checkpoints:** ระบุจุดสำคัญที่ต้องหยุดรอ:
   - `- [ ] **Reviewed by AI Architect**` (สำหรับ Sub-Agent ผ่าน `adlc-doc-reviewer` ตรวจสอบ Adversarial)
   - `- [ ] **Checkpoint 1 (Human Lead Approval)**` (สำหรับมนุษย์ Sign-off ก่อนเริ่มเขียนโค้ด)
5. **Artifact Lifecycle Notice:** ระบุว่าผลลัพธ์การทดสอบของแผนนี้จะถูกสกัดไปเป็น Walkthrough ใน Merge Request Description ตามมาตรฐาน Ephemeral Artifacts

จงบันทึกผลลงในไฟล์ `adlc/plan.md` และอย่าเพิ่งแก้ไขโค้ดจนกว่าจะได้รับคำสั่งยืนยัน
```

---

### Tips การใช้งาน:
- **คำสั่งปลดล็อก:** เมื่อมนุษย์ตรวจสอบไฟล์ `plan.md` แล้ว ให้พิมพ์ยืนยันด้วยข้อความ เช่น:  
  `"อนุมัติแผน เริ่มเขียนโค้ดตาม plan.md ได้"`
- **TDD Enforcement:** ในแผนงานต้องบังคับให้เขียน Test Case ให้ Fail ก่อนเสมอ จึงจะเริ่มเขียน Implementation
