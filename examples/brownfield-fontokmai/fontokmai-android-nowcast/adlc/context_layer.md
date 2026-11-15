# ADLC Stage 2 Supplement: Governed Context & Tool Inventory (`context_layer.md`)

> **Target Project:** `FonTokMai-Android`  
> **Security Level:** Air-gapped / Local Device Execution  

---

## 1. Governed Tool & API Inventory

| Tool / API Name | Description | Access Mode | Rate Limit / Timeout | Failure Mode |
| :--- | :--- | :--- | :--- | :--- |
| `get_local_radar_matrix` | อ่านค่า dBZ พิกเซลรอบจุดผู้ใช้จากหน่วยความจำเครื่อง | **Read-Only** | 1 req/sec, 100ms | คืนค่าเมทริกซ์ว่างเปล่า |
| `query_recent_alerts` | ค้นหาประวัติการแจ้งเตือนในตาราง `nowcast_alerts` | **Read-Only** | 50 req/sec, 50ms | คืนค่า List ว่าง |
| `insert_nowcast_record` | บันทึกการวิเคราะห์ใหม่ลง SQLite | **Write-Only** | Async Background | ไม่บล็อก UI Thread |
| `dispatch_system_notification`| ยิง Android Notification ผ่าน NotificationManager | **Execute (Guarded)** | สูงสุด 1 ครั้ง/60 นาที/พิกัดเดิม | ไม่อนุญาตให้ยิงซ้ำหากยังไม่ครบ 60 นาที |

---

## 2. Knowledge Base & Grounding Context
- **ความสัมพันธ์ค่า dBZ กับคำบรรยายฝน:**
  - `20 - 30 dBZ`: ฝนละอองหรือตกปรอยๆ
  - `30 - 45 dBZ`: ฝนตกปานกลาง ถนนเปียกลื่น
  - `45 - 55 dBZ`: ฝนตกหนัก มีโอกาสเกิดน้ำท่วมขังรอการระบาย
  - `> 55 dBZ`: ฝนตกหนักมาก ลมกระโชกแรง อาจมีฟ้าผ่า

---

## 3. Token & Latency Budget Control
- **Maximum Execution Time:** $\le 800\text{ ms}$ (Total pipeline)
- **Token Input Budget:** $\le 450\text{ tokens}$
- **Token Output Budget:** $\le 80\text{ tokens}$ (ประมาณ 1-2 ประโยคภาษาไทย)
- **Cost Target:** $\$0.0000$ (ใช้ Local Small Language Model บนเครื่อง หรือ Template Deterministic Fallback)
