# ADLC Stage 2 Supplement: Governed Context & Tool Inventory (`context_layer.md`)

> **Project:** RainWise  
> **Security Level:** Serverless Cloud Run + Secret Manager  

---

## 1. Tool & API Inventory

| Tool Name | Description | Permissions | Timeout | Fallback |
| :--- | :--- | :--- | :--- | :--- |
| `fetch_openweather` | ดึงข้อมูลพยากรณ์อากาศ 24 ชั่วโมง | Read-Only | 2000ms | ใช้แคชใน Redis |
| `send_line_push` | ยิงข้อความเข้า LINE Messaging API | Write / Send | 3000ms | Retry พร้อม Exponential Backoff |
| `cache_query` | ตรวจสอบ Redis Cache | Read/Write | 200ms | ถือว่า Cache Miss |

---

## 2. Token Budget & Cost Limits
- **Max Tokens per Request:** 350 tokens (Input: 250, Output: 100)
- **Model:** Gemini 2.5 Flash / Claude Haiku
- **Cost Cap:** $\le \$0.0005$ ต่อ 1 การวิเคราะห์
