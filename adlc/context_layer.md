# ADLC Stage 2 Supplement: Governed Context & Tool Inventory (`context_layer.md`)

> **Feature:** `adlc loop` & Notifier  
> **Security Level:** Safe Local Execution  

---

## 1. Governed Tool & API Inventory

| Tool / API Name | Description | Access Mode | Timeout | Failure Mode |
| :--- | :--- | :--- | :--- | :--- |
| `read_adlc_state` | อ่านไฟล์ Markdown ในโฟลเดอร์ `adlc/` | Read-Only | 50ms | คืนค่า Missing stage |
| `macos_notify` | เรียก `osascript` ส่ง Desktop Notification | Execute | 1000ms | ละเว้นเมื่อไม่ได้รันบน macOS |
| `telegram_send` | ยิง POST ไปยัง `api.telegram.org` | Network Outbound | 3000ms | พิมพ์คำเตือน ไม่บล็อกลูป |
| `discord_send` | ยิง POST ไปยัง Discord Webhook URL | Network Outbound | 3000ms | พิมพ์คำเตือน ไม่บล็อกลูป |

---

## 2. Token Budget & Cost Limits
- **Watcher Token Cost:** $\$0.00$ (0 tokens consumed during polling)
- **Memory Footprint:** $< 35\text{ MB}$ RSS Node process
