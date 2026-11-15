# ADLC Stage 2: Technical & Product Specification (`spec.md`)

> **Status:** Draft | Pending Review | Approved  
> **Source Intent:** `intent.md` (Approved)  
> **Architect / Lead:** [ชื่อสถาปนิกหรือผู้รับผิดชอบ]  
> **Last Updated:** [YYYY-MM-DD]  

---

## 1. User Stories & Acceptance Criteria (Gherkin Format)
*แตกเป้าหมายจาก `intent.md` ให้เป็นฟังก์ชันการทำงานที่ทดสอบได้ตามมาตรฐาน Behavior-Driven*

### Story 1: [ชื่อฟังก์ชันหลัก]
- **As a** [กลุ่มผู้ใช้]
- **I want to** [สิ่งที่ต้องการทำในระบบ]
- **So that** [คุณค่าหรือประโยชน์ที่ได้รับ]

**Acceptance Criteria:**
```gherkin
Scenario: [สภาวะปกติ - Happy Path]
  Given [เงื่อนไขเริ่มต้น เช่น ผู้ใช้อยู่ในเขตที่มีกลุ่มฝนกำลังเคลื่อนเข้าใกล้]
  When [การกระทำเกิดขึ้น เช่น แอปพลิเคชันทำการดึงข้อมูลเรดาร์รอบใหม่]
  Then [ผลลัพธ์ที่คาดหวัง เช่น ระบบต้องสร้างข้อความแจ้งเตือนสรุปสถานการณ์ใน < 1 วินาที]

Scenario: [กรณีขอบเขตหรือเกิดข้อผิดพลาด - Edge / Error Case]
  Given [เงื่อนไขผิดปกติ เช่น ข้อมูลเรดาร์ไม่สมบูรณ์หรือเครือข่ายออฟไลน์]
  When [ระบบพยายามประมวลผล]
  Then [ระบบต้องใช้ข้อมูลแคชล่าสุดพร้อมระบุเวลาอัปเดต หรือไม่ส่งแจ้งเตือนที่ผิดพลาด]
```

---

## 2. System Architecture & Component Interaction
*สถาปัตยกรรมระดับโมดูล ทิศทางการไหลของข้อมูล (Data Flow) และจุดเชื่อมโยง*

```
[External Radar / Weather API] 
          │
          ▼ (Deterministic Fetcher)
[Local Storage / SQLite Cache]
          │
          ├───► [Deterministic Calculation Engine: Vector Movement & Distance]
          │
          └───► [Probabilistic AI Context Engine: Weather Summary Generation]
                         │
                         ▼
             [UI Alert & Radar Map Screen]
```

### Component Breakdown
1. **Module A:** [หน้าที่และขอบเขตความรับผิดชอบ]
2. **Module B:** [หน้าที่และขอบเขตความรับผิดชอบ]

---

## 3. Data Schema & API Contracts
*โครงสร้างข้อมูลและข้อตกลงในการเชื่อมต่อ*

### 3.1 Data Schema (SQL / Entities)
```sql
-- ตัวอย่าง Table Definition หรือ State Model
CREATE TABLE IF NOT EXISTS weather_nowcast_summary (
    id TEXT PRIMARY KEY,
    timestamp INTEGER NOT NULL,
    latitude REAL NOT NULL,
    longitude REAL NOT NULL,
    rain_probability REAL NOT NULL,
    intensity_category TEXT NOT NULL,
    human_summary TEXT NOT NULL,
    created_at INTEGER NOT NULL
);
```

### 3.2 API Contracts (Request / Response)
```json
{
  "request": {
    "lat": 13.7563,
    "lon": 100.5018,
    "radius_km": 15
  },
  "response": {
    "status": "success",
    "is_rain_incoming": true,
    "estimated_arrival_minutes": 25,
    "intensity": "moderate",
    "summary_th": "มีกลุ่มฝนปานกลางกำลังเคลื่อนเข้ามาจากทิศตะวันตกเฉียงใต้ คาดว่าจะเริ่มตกในอีกประมาณ 25 นาที"
  }
}
```

---

## 4. Separation of Concerns: SDLC vs ADLC Boundary
*การแบ่งส่วนตรรกะตายตัว (Deterministic Code) ออกจากส่วนที่ใช้ AI ตัดสินใจตามบริบท (Probabilistic Behavior) อย่างชัดเจน*

| Dimension | Deterministic SDLC Gate (ตรรกะตายตัว) | Probabilistic ADLC Gate (ตรรกะความน่าจะเป็น/AI) |
| :--- | :--- | :--- |
| **ส่วนประกอบของระบบ** | การคำนวณพิกัด, การแปลงค่า dBZ เป็น mm/hr, Network Polling, Database Transactions | การสรุปใจความสภาพอากาศ, การให้คำแนะนำตามบริบทผู้ใช้, การคาดการณ์แนวโน้มจากหลายแหล่ง |
| **เกณฑ์การตรวจสอบ** | Unit Test แบบ Pass/Fail 100%, Linting, Typecheck, Static Analysis | Semantic Similarity, Faithfulness Score, LLM-as-a-judge, Hallucination Check |
| **การจัดการข้อผิดพลาด** | Try-Catch, Retry with exponential backoff, Strict Fallbacks | Circuit Breaker, Fallback เป็นข้อความ Template มาตรฐานเมื่อ AI ไม่มั่นใจ |

---

## 5. Alignment with Engineering Standards
- **Language & Framework:** [เช่น Kotlin 2.x + Jetpack Compose บน Android / Swift 6 + SwiftUI บน iOS]
- **Architectural Pattern:** [เช่น Clean Architecture + MVI/MVVM, Offline-First]
- **Branch Target & Hierarchy:** กฎการแตกกิ่งและการส่ง PR ต้องเป็นไปตามมาตรฐาน (เช่น Feature branch เข้าสู่ `staging`)
- **Coding Conventions:** ห้ามมี Dead code, ห้ามละเลย Error Handling, คอมเมนต์เป็นไปตามมาตรฐานทีม

---

## 6. Human Sign-off
- [ ] **Reviewed & Approved by System Architect**
- **Architect Name:** `_________________________`
- **Date & Signature:** `_________________________`
