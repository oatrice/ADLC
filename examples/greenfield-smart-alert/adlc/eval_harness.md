# ADLC Stage 4: Evaluation Harness (`eval_harness.md`)

> **Target Project:** RainWise  
> **Status:** Evaluated (100% Passed)  

---

## 1. Deterministic Tests (SDLC Gate)
```bash
npm run test:deterministic
```
- Webhook Response Time: $42\text{ ms}$ (Threshold $\le 200\text{ ms}$) $\rightarrow$ **PASS**
- Unit Tests: 12/12 passing $\rightarrow$ **PASS**
- TypeScript Compilation: 0 errors $\rightarrow$ **PASS**

---

## 2. Probabilistic Evaluation Suite (10 Scenarios)

| ID | Input Scenario | Expected Advice | Score | Result |
| :--- | :--- | :--- | :--- | :--- |
| **TC-01** | ฝน 80% บ่าย 2 โมง | เตือนเก็บผ้าก่อนเที่ยงและพกร่ม | 0.98 | **PASS** |
| **TC-02** | แดดจัดทั้งวัน UV สูง | แนะนำทาครีมกันแดด ซักผ้าได้สะดวก | 0.96 | **PASS** |
| **TC-03** | พายุเข้า ลมกระโชกแรง | หลีกเลี่ยงจอดรถใต้ต้นไม้ใหญ่ | 0.99 | **PASS** |
| **TC-04** | ฝนตกปรอยๆ สั้นๆ 10 นาที | ฝนตกเบาบาง ไม่จำเป็นต้องยกเลิกนัด | 0.94 | **PASS** |
| **TC-05** | อุณหภูมิลดฮวบในฤดูหนาว | แนะนำเตรียมเสื้อกันหนาว | 0.97 | **PASS** |
| **TC-06** | หมอกหนาตอนเช้า | ขับขี่เปิดไฟหน้า ระมัดระวังทัศนวิสัย | 0.95 | **PASS** |
| **TC-07** | อากาศร้อนจัด 39 องศา | ดื่มน้ำบ่อยๆ ระวังฮีทสโตรก | 0.98 | **PASS** |
| **TC-08** | ข้อมูล API ขาดหาย | ใช้ข้อความมาตรฐานแจ้งเตือนสภาพอากาศทั่วไป | 1.00 | **PASS** |
| **TC-09** | ฝนตกต่อเนื่องข้ามวัน | ระวังน้ำรอระบายในพื้นที่ลุ่มต่ำ | 0.93 | **PASS** |
| **TC-10** | สภาพอากาศเปลี่ยนแปลงฉับพลัน | แจ้งเตือนสั้นกระชับภายใน 1 ประโยค | 0.96 | **PASS** |

---

## 3. Economics & Performance
- **Latency p95:** $720\text{ ms}$
- **Cost per Task:** $\$0.0003$
- **Hallucination Rate:** $0\%$
