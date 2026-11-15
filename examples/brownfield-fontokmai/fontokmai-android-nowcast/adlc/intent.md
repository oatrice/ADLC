# ADLC Stage 1: Intent Document (`intent.md`)

> **Status:** Approved by Human Lead  
> **Project Type:** Brownfield (โปรเจกต์เดิม)  
> **Target System / Repo:** `FonTokMai-Android` (Android Native, Jetpack Compose, Kotlin)  
> **Owner / Author:** Mobile & Platform Team  
> **Last Updated:** 2026-11-15  

---

## 1. Problem Statement & Measurable Outcome

### 1.1 The Core Problem
- **ปัญหาปัจจุบัน:** ผู้ใช้งาน FonTokMai สามารถดูแผนที่เรดาร์ฝนได้ชัดเจน แต่ต้องใช้สายตาตีความกลุ่มฝนและทิศทางลมด้วยตัวเอง ทำให้ผู้ขับขี่มอเตอร์ไซค์หรือคนเดินทางไม่ทราบว่า "จุดที่ตัวเองยืนอยู่ ฝนจะตกในอีกกี่นาที และตกหนักแค่ไหน"
- **ต้นตอของปัญหา:** การแสดงภาพเรดาร์ดิบ (dBZ Heatmap) ยังขาด **ชั้นความเข้าใจเชิงภาษา (Contextual Explanation Layer)** ที่แปลงข้อมูลพิกัดและความเข้มข้นของฝนให้กลายเป็นการแจ้งเตือนที่เข้าใจได้ทันที

### 1.2 Target Outcomes & Success Metrics
- **Business / User Outcome:** แจ้งเตือนสถานการณ์ฝนล่วงหน้า 15-30 นาทีด้วยข้อความกระชับ ตรงจุด และเข้าใจง่าย
- **Measurable Key Results (KPIs):**
  - KPI 1: การประมวลผลข้อความแจ้งเตือนต้องใช้เวลา On-device หรือ Edge Inference $< 800\text{ ms}$
  - KPI 2: อัตราการแจ้งเตือนผิดพลาด (False Alarm / Hallucination) $= 0\%$ โดยอ้างอิงจากข้อมูลเรดาร์จริง
  - KPI 3: ห้ามเพิ่มปริมาณการใช้แบตเตอรี่ของแอปเกิน $1.5\%$ ต่อวัน

### 1.3 Target Audience & Personas
- **Primary Persona:** ผู้ขับขี่มอเตอร์ไซค์และไรเดอร์ส่งของในกรุงเทพฯ ที่ต้องการตัดสินใจภายใน 3 วินาทีว่าจะจอดสวมชุดกันฝนหรือเดินทางต่อ

---

## 2. Context & Business Rules

### 2.1 Critical Business Logic & Invariants
- [x] **Rule 1 (ADR-0002 Compliance):** สถาปัตยกรรมยังคงเป็น **On-Device First** ห้ามส่งพิกัด GPS ละเอียดของผู้ใช้ขึ้นไปประมวลผลบนเซิร์ฟเวอร์ภายนอกเพื่อรักษาความเป็นส่วนตัว
- [x] **Rule 2:** หากค่าความเข้มข้นของเรดาร์ในรัศมี 10 กม. มีค่า $< 15\text{ dBZ}$ ให้ถือว่าไม่มีฝน และห้ามส่ง Notification รบกวนผู้ใช้
- [x] **Rule 3:** อัตราการยิง Push Notification ในพื้นที่เดิมต้องไม่ถี่เกิน 1 ครั้งต่อ 60 นาที

---

## 3. Permission Boundaries & Constraints (Strict Guardrails)

### 3.1 Strict "DO NOT TOUCH" Zones
- 🚫 **ห้ามแตะต้องโมดูลเรดาร์เดิม:** `app/src/main/java/.../radar/RadarTileEngine.kt` และ `MapLibreRadarLayer.kt` (ต้องให้การเรนเดอร์แผนที่ทำงานเหมือนเดิม 100%)
- 🚫 **ห้ามเปลี่ยน Schema ของฐานข้อมูล SQLite `fonmayang.db`:** หากต้องการเก็บข้อมูลใหม่ ให้สร้าง Table ใหม่แยกต่างหาก ห้ามดัดแปลงตารางหลัก
- 🚫 **ห้ามเปิดใช้ Cloud API ภายนอกที่คิดเงินเป็นรายกิโลเมตรหรือไม่มีโควตาคุม:** ทุกการเรียก AI ต้องอยู่ภายใต้ Token Budget ที่กำหนด

---

## 4. Evidence for Next Step (Gatekeeper Criteria)
- [x] สอดคล้องกับ ADR-0002 (On-device architecture)
- [x] ระบุเขตห้ามแตะต้องในโค้ดชัดเจน
- [x] ผู้ดูแลระบบอนุมัติเป้าหมายและสโคปของฟีเจอร์แล้ว

---

## 5. Human Sign-off
- [x] **Reviewed & Approved by Human Lead**
- **Reviewer Name:** `oatrice`
- **Date:** `2026-11-15`
- **Feedback:** "อนุมัติแผน Intent นี้ ให้เริ่มทำ spec.md และแยกชั้น Deterministic ให้ชัดเจนตาม ADR-0002"
