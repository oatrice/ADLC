# ADLC Stage 2 Supplement: Governed Context & Tool Inventory (`context_layer.md`)

> **Status:** Draft | Pending Review | Approved  
> **Linked Spec:** `spec.md`  
> **Security & Compliance Level:** [Standard / Strict / Air-gapped]  
> **Last Updated:** [YYYY-MM-DD]  

---

## 1. Governed Tool & API Inventory
*รายการ Tools, Function Calling, และ External APIs ที่ Agent หรือระบบ AI มีสิทธิ์เรียกใช้ พร้อมระดับสิทธิ์ (Permissions) และมาตรการป้องกันความปลอดภัย*

| Tool / API Name | Description | Access Mode | Rate Limit / Timeout | Failure Mode & Fallback |
| :--- | :--- | :--- | :--- | :--- |
| `get_radar_tiles` | ดึงรูปภาพหรือข้อมูลเรดาร์ฝนดิบรอบพิกัด | **Read-Only** | 60 req/min, 3000ms | ใช้แคชใน Local Storage หากไม่สำเร็จ |
| `query_local_db` | ค้นหาประวัติการแจ้งเตือนและสถิติในเครื่อง | **Read-Only** | 100 req/sec, 500ms | คืนค่า Empty list |
| `record_alert_log` | บันทึกประวัติการส่งแจ้งเตือนลงฐานข้อมูล | **Write-Only (Append)** | No limit, 1000ms | ละเว้นการบันทึก (Non-blocking) |
| `push_notification`| ยิง Push Notification ไปยังหน้าจอผู้ใช้ | **Execute (Guarded)** | สูงสุด 1 ครั้ง/ชม./ผู้ใช้ | ไม่อนุญาตให้ยิงซ้ำหากเกิน Quota |

---

## 2. Knowledge Base & Grounding Context
*แหล่งข้อมูลความรู้และบริบทที่ใช้ในการ Grounding การทำงานของ Agent เพื่อป้องกันปัญหาข้อมูลหลอน (Hallucination)*

### 2.1 Static Knowledge (สิ่งที่ตรึงไว้ใน Context)
- **พจนานุกรมระดับความรุนแรงของฝน (dBZ Scale):**
  - `< 20 dBZ`: ฝนละอองหรือเมฆครึ้ม (Light/Drizzle)
  - `20 - 35 dBZ`: ฝนตกโปรยปรายถึงปานกลาง (Moderate Rain)
  - `35 - 50 dBZ`: ฝนตกหนัก (Heavy Rain)
  - `> 50 dBZ`: ฝนตกหนักมาก อาจมีลูกเห็บหรือพายุฝนฟ้าคะนอง (Severe / Hail)
- **กฎเกณฑ์ภาษาและ Tone of Voice:** กระชับ เข้าใจง่าย สื่อความปลอดภัย ไม่สร้างความตื่นตระหนก

### 2.2 Dynamic Grounding Context (ดึงมาตามเวลาจริง)
- พิกัดผู้ใช้ปัจจุบัน (ปัดเศษทศนิยมเพื่อความเป็นส่วนตัว)
- ทิศทางและความเร็วลมจากสถานีตรวจวัดล่าสุด
- เวลาปัจจุบัน (Timestamp) ในเขตเวลาท้องถิ่น (Asia/Bangkok)

---

## 3. Context Drift & Staleness Prevention
*แนวทางการตรวจสอบและป้องกันไม่ให้ข้อมูลในระบบ AI Agent ล้าสมัยหรือคลาดเคลื่อนจากความเป็นจริง*

- **TTL (Time to Live) ของข้อมูลบริบท:**
  - ข้อมูลเรดาร์ฝน: อายุไม่เกิน 10 นาที (Stale ทันทีหลัง 15 นาที)
  - ข้อมูลสภาพอากาศผิวพื้น: อายุไม่เกิน 30 นาที
- **In-flight Verification:** ก่อนที่ Agent จะสังเคราะห์ข้อความสรุป ต้องตรวจสอบเสมอว่า `current_timestamp - data_timestamp < MAX_TTL`
- **Fallback Trigger:** หากตรวจพบว่าข้อมูลเรดาร์มีอายุมากกว่า 30 นาที ให้ระงับการแจ้งเตือนเชิงพยากรณ์ล่วงหน้า และแสดงข้อความแจ้งผู้ใช้ว่า "ข้อมูลเรดาร์อยู่ระหว่างรออัปเดต"

---

## 4. Token & Context Budget Control
*การบริหารจัดการขนาด Context Window เพื่อควบคุมต้นทุนและลด Latency*

- **System Prompt Budget:** สูงสุด 1,200 Tokens (รวม Rules และ Tool Definitions)
- **Dynamic Context Budget:** สูงสุด 1,500 Tokens ต่อการวิเคราะห์ 1 ครั้ง
- **Max Output Tokens:** 300 Tokens สำหรับการสรุปข้อความแจ้งเตือน
- **Pruning & Compression Strategy:** ตัดประวัติการสนทนาหรือการวิเคราะห์ครั้งก่อนหน้าทิ้งทุกรอบ (Stateless per trigger) โดยไม่เก็บ Sliding Window ยาวเกินความจำเป็น

---

## 5. Security & Isolation Gate
- [ ] เครื่องมือทั้งหมดได้รับการจำกัดสิทธิ์ (Least Privilege Principle)
- [ ] ไม่มีคำสั่งใดที่สามารถเข้าถึง Shell คำสั่งระบบ หรือสิทธิ์ Root/Admin ได้โดยตรง
- [ ] ไม่อนุญาตให้ Agent ส่งข้อมูล PII หรือพิกัดละเอียดออกนอกระบบ (Data Leakage Protection)
