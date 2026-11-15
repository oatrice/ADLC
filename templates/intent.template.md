# ADLC Stage 1: Intent Document (`intent.md`)

> **Status:** Draft | Pending Human Review | Approved  
> **Project Type:** [Greenfield (โปรเจกต์ใหม่) | Brownfield (โปรเจกต์เดิม)]  
> **Target System / Repo:** [ชื่อโปรเจกต์หรือ Repository เช่น FonTokMai-Android]  
> **Owner / Author:** [ชื่อผู้รับผิดชอบ]  
> **Last Updated:** [YYYY-MM-DD]  

---

## 1. Problem Statement & Measurable Outcome
*อธิบายปัญหาที่แท้จริงจากมุมมองธุรกิจหรือผู้ใช้ และผลลัพธ์ที่ต้องการ โดยมุ่งเน้นไปที่เป้าหมายปลายทาง ไม่ผูกมัดกับวิธีการทางเทคนิคเฉพาะทางล่วงหน้า*

### 1.1 The Core Problem
- **ปัญหาปัจจุบัน:** [อธิบายว่าอะไรคือปัญหา อาการที่เกิดขึ้น และกระทบใคร]
- **ต้นตอของปัญหา (Root Cause / Pain Point):** [ทำไมปัญหานี้ถึงยังไม่ได้รับการแก้ไข หรือทำไมวิธีเดิมไม่ตอบโจทย์]

### 1.2 Target Outcomes & Success Metrics
- **Business / User Outcome:** [ผลลัพธ์เชิงธุรกิจหรือประสบการณ์ผู้ใช้ที่ต้องการให้เกิดขึ้น]
- **Measurable Key Results (KPIs):**
  - KPI 1: [เช่น ความเร็วในการแจ้งเตือนลดลงเหลือ < 30 วินาที]
  - KPI 2: [เช่น อัตราความพึงพอใจของผู้ใช้ > 85%]
  - KPI 3: [เช่น ไม่เพิ่มภาระค่าใช้จ่าย Cloud เกิน $50/เดือน]

### 1.3 Target Audience & Personas
- **Primary Persona:** [ผู้ใช้งานกลุ่มหลัก เช่น ผู้ขับขี่มอเตอร์ไซค์ที่ต้องการรู้ว่าฝนจะตกในอีก 15 นาทีข้างหน้าหรือไม่]
- **Secondary Persona:** [ผู้ใช้งานกลุ่มรอง เช่น ผู้ดูแลระบบ หรือแอดมิน]

---

## 2. Context & Business Rules
*บริบท กฎเกณฑ์ทางธุรกิจ และข้อกำหนดโดเมนที่ AI Agent ต้องเข้าใจอย่างถ่องแท้เพื่อป้องกันการตัดสินใจที่ผิดพลาดหรือขัดแย้งกับหลักการขององค์กร*

### 2.1 Critical Business Logic & Invariants
- [ ] **Rule 1:** [เช่น ต้องทำงานแบบ Offline-first ได้ หากไม่มีอินเทอร์เน็ตต้องแสดงผลข้อมูลล่าสุดที่มี]
- [ ] **Rule 2:** [เช่น การแจ้งเตือนต้องไม่รบกวนผู้ใช้เกิน 1 ครั้งต่อชั่วโมงในพื้นที่เดิม]
- [ ] **Rule 3:** [เช่น ข้อมูลตำแหน่งละติจูด/ลองจิจูดของผู้ใช้ต้องเก็บเฉพาะบนเครื่อง (Local Storage) ห้ามส่งขึ้น Cloud เพื่อความเป็นส่วนตัว]

### 2.2 System & Domain Context
- **ความสัมพันธ์กับระบบข้างเคียง:** [เช่น พึ่งพาข้อมูลเรดาร์ฝนจาก TMD API หรือ Open-Meteo]
- **ข้อจำกัดเชิงฮาร์ดแวร์ / เครือข่าย:** [เช่น รองรับบน Android 10+ และ iOS 16+, ปริมาณแบตเตอรี่ต้องไม่ถูกใช้เกิน 3% ต่อวัน]

---

## 3. Permission Boundaries & Constraints (Negative Constraints)
*ขอบเขตข้อห้ามที่เข้มงวด (Negative Guardrails) สิ่งที่ AI Agent ห้ามทำ ห้ามแก้ไข หรือห้ามลบเด็ดขาด*

### 3.1 Strict "DO NOT TOUCH" Zones
- 🚫 **ห้ามแตะต้องโค้ดส่วนนี้:** [เช่น ห้ามแตะต้องโมดูล Core Radar Processing หรือ MapLibre Tile Rendering Pipeline]
- 🚫 **ห้ามเปลี่ยน Contract/Schema เดิม:** [เช่น ห้ามแก้ไข SQLite Database Schema v1 หรือ API Response ที่ใช้งานอยู่บน Production]
- 🚫 **ห้ามเพิ่ม External Dependency ที่ไม่จำเป็น:** [เช่น ห้ามเพิ่ม Heavy Library เกิน 2MB โดยไม่ได้รับอนุญาต]

### 3.2 Operational & Security Boundaries
- 🔒 **Secrets & Credentials:** ห้าม Hardcode กุญแจ API Keys, Passwords หรือ Secrets ลงในโค้ดโดยเด็ดขาด
- 🔒 **Access Control:** Agent มีสิทธิ์ระดับ Read-only สำหรับระบบฐานข้อมูล Production และไม่มีสิทธิ์สั่ง Drop/Truncate ตารางใดๆ

---

## 4. Evidence for Next Step (Gatekeeper Criteria)
*หลักฐานหรือเกณฑ์การตรวจสอบที่ต้องแสดงให้มนุษย์อนุมัติ ก่อนที่จะอนุญาตให้ Agent ก้าวเข้าสู่ Stage 2: `spec.md`*

- [ ] **Evidence 1:** มีคำตอบชัดเจนครบทุกข้อสำหรับคำถาม Clarification Questions (ถ้ามี)
- [ ] **Evidence 2:** ขอบเขต Permission Boundaries ชัดเจน และไม่มีข้อขัดแย้งกับสถาปัตยกรรมเดิม
- [ ] **Evidence 3:** Success Metrics สามารถนำไปสร้างเป็นชุดทดสอบวัดผลใน Stage 4 (`eval_harness.md`) ได้จริง

---

## 5. Human Sign-off
- [ ] **Reviewed & Approved by Human Lead**
- **Reviewer Name:** `_________________________`
- **Date & Signature:** `_________________________`
- **Feedback / Condition:** `_________________________`
