# Greenfield Example: RainWise - AI Hyperlocal Weather Warning Service

ตัวอย่างโปรเจกต์ใหม่ (Greenfield Project) ที่สร้างขึ้นมาตั้งแต่เริ่มต้นด้วยวงจร **ADLC (Agentic Development Life Cycle)**:

$$\text{intent.md} \longrightarrow \text{spec.md} \ \& \ \text{context\_layer.md} \longrightarrow \text{plan.md} \longrightarrow \text{eval\_harness.md}$$

---

## ภาพรวมโปรเจกต์ (RainWise)
RainWise คือบริการ Cloud Service / API ที่รับพิกัดผู้ใช้และข้อมูลสภาพอากาศแบบเปิด (OpenWeather / TMD) แล้วแปลงเป็น Webhook Alert แจ้งเตือนผ่าน LINE / Telegram พร้อมแนะนำวิธีเตรียมตัวรับมือสภาพอากาศในชีวิตประจำวัน

## ความแตกต่างของการเริ่มด้วย ADLC บน Greenfield
- **ไม่รีบเขียนโค้ด:** ไม่เริ่มจาก `npm init` หรือ `cargo new` แล้วพิมพ์โค้ดทันที แต่เริ่มจาก `intent.md` เพื่อนิยามปัญหา ขอบเขตข้อห้าม (เช่น ห้ามใช้ Cloud API ที่คิดเงินแพง, ต้องตอบ Webhook ทันที $< 500\text{ ms}$)
- **กำหนด Tool Inventory ก่อน:** ออกแบบ `context_layer.md` เพื่อคุมสิทธิ์การยิง API และคุม Token Budget ตั้งแต่วันแรก
- **TDD & Eval Driven:** เตรียมเกณฑ์วัดผลทั้ง Deterministic Unit Test และ 10 Evaluation Scenarios ใน `eval_harness.md` คู่ขนานไปกับการวางแผน `plan.md`

ดูไฟล์ตัวอย่างทั้งหมดในโฟลเดอร์ [`adlc/`](./adlc/)
