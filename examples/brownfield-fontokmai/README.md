# FonTokMai Brownfield Case Study: ADLC in Action

ตัวอย่างการนำวงจร **ADLC (Agentic Development Life Cycle)** ไปประยุกต์ใช้กับโปรเจกต์เดิมที่มีอยู่จริง (Brownfield) ได้แก่:
- `FonTokMai-Android`: แอป Android (Kotlin + Jetpack Compose + On-Device Radar + MapLibre)
- `FonTokMai-iOS`: แอป iOS (Swift + SwiftUI + CoreImage)
- `FonTokMai-Docs`: แหล่งเก็บเอกสารและ Architecture Decision Records (ADRs)

---

## บริบทและความท้าทายของ Brownfield (FonTokMai)
ในโปรเจกต์เดิมที่มีความซับซ้อนและมีสถาปัตยกรรมเฉพาะตัว (เช่น การคำนวณภาพเรดาร์แบบ On-device ตาม **ADR-0002**):
1. **ความเสี่ยงสูงหากให้ AI ทำงานอิสระ:** หาก AI Agent เข้าไปแก้ไขโค้ดโดยไม่เข้าใจสถาปัตยกรรม อาจเผลอเขียนให้ดึงข้อมูลขึ้น Cloud แทนที่จะรัน On-device หรือไปแก้พิกเซล Loop ทำให้แอปกระตุกและกินแบตเตอรี่
2. **Strict Permission Boundaries:** ต้องมีข้อห้ามเด็ดขาด (Negative Constraints) ห้ามแตะต้อง Tile Rendering Pipeline หรือสูตรพิกัด TMD ดั้งเดิม
3. **Artifact Lifecycle:** ป้องกันไม่ให้ไฟล์ Plan หรือ Scratch Logs เข้าไปปนเปื้อนใน Git History ของแอป โดยผลลัพธ์จะถูกส่งต่อไปยัง Merge Request Description และบันทึกเฉพาะแก่นสำคัญลงใน `docs/adr/` เท่านั้น

---

## สารบัญกรณีศึกษา
1. [`fontokmai-android-nowcast/adlc/`](./fontokmai-android-nowcast/adlc/)
   - ตัวอย่างเอกสาร ADLC ครบทั้ง 4 สเต็ป (`intent.md` $\rightarrow$ `spec.md` $\rightarrow$ `context_layer.md` $\rightarrow$ `plan.md` $\rightarrow$ `eval_harness.md`) สำหรับฟีเจอร์ **"AI Hyperlocal Nowcasting & Commuter Rain Alert"**
2. [`fontokmai-docs-adr/0004-ai-nowcasting-engine.md`](./fontokmai-docs-adr/0004-ai-nowcasting-engine.md)
   - ตัวอย่างการนำผลลัพธ์ที่ได้จากกระบวนการ ADLC ไปสกัดเป็น **Architecture Decision Record (ADR)** ถาวรในโฟลเดอร์เอกสารหลัก
