# ADLC Stage 1: Intent Document (`intent.md`)

> **Project:** RainWise Microservice  
> **Project Type:** Greenfield (โปรเจกต์ใหม่)  
> **Status:** Approved  
> **Target Platform:** Node.js / TypeScript + Cloud Run / Serverless  

---

## 1. Problem Statement & Measurable Outcome
- **Problem:** ผู้ใช้งานทั่วไปมักไม่เข้าใจค่าเปอร์เซ็นต์ฝน (เช่น "มีโอกาสฝนตก 40%") ว่าหมายถึงฝนจะตกแถวบ้านตัวเองหรือไม่ และควรเตรียมร่มหรือเลื่อนการซักผ้าตากผ้าหรือไม่
- **Target Outcome:** ส่งข้อความสรุปทาง LINE / Telegram ในรูปแบบ Actionable Advice ล่วงหน้า 2 ชั่วโมงในภาษาที่เข้าใจง่าย
- **Success Metrics:**
  - Webhook Response Time: $\le 200\text{ ms}$ (ตอบ 200 OK ทันที ตามกฎ Serverless Webhook Fast Response)
  - Processing Cost per Alert: $\le \$0.0008$
  - User Satisfaction Rating: $\ge 4.5 / 5$

---

## 2. Context & Business Rules
- [x] **Rule 1 (Serverless Fast Webhook Rule):** หากเป็น Webhook Endpoint ต้อง Return `200 OK` ทันที แล้วส่งงานประมวลผลเข้า Queue หรือ Background Worker ห้ามรอผล AI
- [x] **Rule 2:** สรุปสภาพอากาศต้องมีคำแนะนำที่เป็นประโยชน์ต่อชีวิตประจำวัน (Actionable advice) เสมอ เช่น ตากผ้า, ล้างรถ, หรือพกร่ม
- [x] **Rule 3:** ไม่ส่งข้อความซ้ำหากสภาพอากาศไม่มีการเปลี่ยนแปลงอย่างมีนัยสำคัญ

---

## 3. Permission Boundaries & Constraints (Negative Constraints)
- 🚫 **ห้ามรัน Heavy AI Processing ใน Webhook Handler โดยตรง**
- 🚫 **ห้าม Commit API Keys หรือ Secrets ลงใน Repository** (ใช้ Secret Manager หรือ `.env`)
- 🚫 **ห้ามใช้ External Paid API เกินโควตาฟรี** (จำกัด Rate Limit อย่างเข้มงวด)

---

## 4. Evidence for Next Step
- [x] Clarification Questions ได้รับการตอบครบถ้วน
- [x] Business Invariants ชัดเจน
- [x] ได้รับการอนุมัติเพื่อก้าวสู่ `spec.md`
