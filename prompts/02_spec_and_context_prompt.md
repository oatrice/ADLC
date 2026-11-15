# Prompt 2: การสร้าง `spec.md` และ `context_layer.md` (ออกแบบสเปกและบริบท)

> **เป้าหมาย:** เมื่อได้ `intent.md` ที่มนุษย์ตรวจสอบและอนุมัติแล้ว ใช้ Prompt นี้เพื่อแตกงานออกแบบสถาปัตยกรรม สัญญา API และโครงสร้างเครื่องมือ/บริบท (Governed Context) พร้อมแยก Deterministic SDLC ออกจาก Probabilistic ADLC

```markdown
อ้างอิงจากไฟล์ `intent.md` ด้านล่างนี้ [แนบเนื้อหา intent.md หรืออ้างอิงไฟล์]
จงทำหน้าที่เป็น System Architect เพื่อสร้างเอกสาร 2 ไฟล์สำหรับให้ทีม Sub-agents นำไปพัฒนาต่อ:

1. **`spec.md` (Technical & Product Specification):**
   - แตกเป้าหมายจาก `intent.md` ออกเป็น User Stories และ Acceptance Criteria (ในรูปแบบ Gherkin)
   - ออกแบบสถาปัตยกรรมระบบ โครงสร้างฐานข้อมูล (Schema) และ API Contracts
   - ระบุส่วนที่ต้องใช้ตรรกะตายตัว (SDLC - Deterministic Code) แยกออกจากส่วนที่ต้องใช้ AI/Agent ตัดสินใจตามบริบท (ADLC - Probabilistic Behavior) อย่างชัดเจน
   - ตรวจสอบความสอดคล้องกับมาตรฐานของโปรเจกต์: [ระบุ Tech Stack หรือ Coding Standard ของทีม เช่น Jetpack Compose, SwiftUI, Clean Architecture, Offline-first]

2. **`context_layer.md` (Governed Context & Tool Inventory):**
   - กำหนดรายการ Tools / APIs ที่ระบบหรือ Agent ต้องเรียกใช้ พร้อมสิทธิ์การเข้าถึง (Read/Write) และ Fallback Mechanism
   - ระบุแหล่งข้อมูลความรู้ (Knowledge Base) ที่จำเป็น และแนวทางป้องกันข้อมูลล้าสมัย (Context Drift / TTL)
   - กำหนด Token Budget (เพดาน Input/Output Tokens) เพื่อควบคุมต้นทุนและ Latency

จงเขียนเอกสารทั้ง 2 ไฟล์ลงในโฟลเดอร์ `adlc/`
```

---

### Tips การใช้งาน:
- **เน้นย้ำจุดแบ่ง SDLC vs ADLC:** จุดนี้คือตัวชี้วัดความเสถียรของระบบ ถ้าการคำนวณที่ควรเป็นสูตรคณิตศาสตร์หรือตรรกะตายตัวหลุดไปให้ AI คิด ระบบจะไม่เสถียรทันที
- **ตรวจสอบ Tool Permissions:** ตรวจสอบว่าไม่มี Tool ไหนที่ได้รับสิทธิ์ Write/Delete โดยไม่จำเป็น
