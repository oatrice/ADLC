# Anti-Slop Playbook — Software Engineering

> หลักการเดียว: **AI แทน "แรง" ได้ แต่แทน "เจตนา" และ "หลักฐาน" ไม่ได้**
>
> Slop = AI เป็นเจ้าของการตัดสินใจ หรือ AI เป็นแหล่งของข้อเท็จจริง
> Craft = คนเป็นเจ้าของการตัดสินใจ ของจริงเป็นแหล่งข้อเท็จจริง — AI แค่เร่งงานที่เหลือ

เอกสารนี้ครอบคลุมเฉพาะฝั่ง software engineering
ฝั่งวิดีโอ/คอนเทนต์แยกไปอยู่ที่ Cerebro: `content/ideas/anti-slop-video-playbook.md`

---

## 1. สามตัวชี้วัดที่ใช้ตัดสินได้จริง

ใช้แทนความรู้สึก "ดูเนียนดี" ซึ่งเชื่อไม่ได้

| ตัวชี้วัด | คำถาม | ผ่านเมื่อ |
| :--- | :--- | :--- |
| **Decision Trace** | ถ้าถามว่า "ทำไมเลือกแบบนี้" ตอบได้จาก artifact ไหม (ADR, comment, PR description) | ตอบได้โดยไม่ต้องเปิด AI chat |
| **Substitution Test** | เอา AI ออก งานนี้ยังเหลือ "คน" อยู่ไหม | เหลือการตัดสินใจ ไม่ใช่แค่ format |
| **Evidence Load** | ทุก claim (ฟีเจอร์, ตัวเลข, ผลลัพธ์) มี primary artifact รองรับกี่ % | ≥ 80% (heuristic) |

อาการร่วมที่เจอทั้งโค้ดและวิดีโอ: **เนียน แต่กลวง** — surface เรียบจนไม่มีรอยการตัดสินใจให้ยึด

---

## 2. Hallmarks ของ AI Code Slop

| อาการ | หน้าตาจริง |
| :--- | :--- |
| Speculative generality | interface/factory/DI ที่มี implement เดียว และยังไม่มีผู้ใช้คนที่สอง |
| Hallucinated surface | import ที่ไม่มีจริง, config key ที่ไม่มีใครอ่าน, API ที่ "น่าจะมี" |
| Generic UI | default component library, ทุกอย่างเป็น card + gradient + emoji icon, ไม่มีการตัดสินใจเรื่อง hierarchy |
| Buzzword microcopy | "Seamlessly", "Empower", "Supercharge", "Unlock", "Effortless" |
| Bloated PR | 40 ไฟล์ ปน feature + refactor + reformat จน review ไม่ได้จริง |
| Theatrical error handling | try/catch กลืน error, fallback ที่ซ่อน failure แทนที่จะ scream |
| Self-fulfilling tests | test เขียนตาม implementation ไม่ใช่ behavior, coverage สูงแต่จับ regression ไม่ได้ |
| Comment ที่บรรยายโค้ด | `// loop through items` แทนที่จะอธิบาย *why* |
| Dependency เพื่อ 5 บรรทัด | เพิ่ม lib เพื่อฟังก์ชันที่เขียนเองได้ใน 20 บรรทัด |

---

## 3. HITL Gates (บังคับใช้เป็น gate ไม่ใช่คำแนะนำ)

1. **Design Gate — ก่อน prompt แรก**
   เขียน 1 หน้า: ปัญหา, constraint, **non-goals**, interface ที่ต้องการ
   เขียนไม่ได้ = ยังไม่ควรให้ AI เขียนโค้ด
2. **Vertical Slice Gate**
   ให้ AI ผลิตทีละ slice ที่รันได้จริง ≤ ~300 LOC ต่อรอบ ห้าม "generate ทั้ง app" ในครั้งเดียว
3. **Explain-Back Gate**
   ต้องอธิบายทุกบรรทัดที่จะ merge ได้ด้วยปากเปล่า อธิบายไม่ได้ = ยังไม่ merge
   (gate นี้รักษา mental ownership และแก้อาการอื่นได้เกือบทั้งหมด)
4. **Deletion Gate**
   abstraction ใหม่ทุกตัวต้องตอบได้ว่า "ทำไมไม่ใช่ฟังก์ชันตรง ๆ" ตอบไม่ได้ → ลบ
5. **Diff Budget Gate**
   PR ที่ต้องอ่านจริง ≤ ~400 LOC, แยก refactor ออกจาก behavior change คนละ PR เสมอ
6. **Copy Gate**
   UI string ทุกตัวมี owner ที่เป็นคน มี voice/tone doc ห้าม merge string ที่ AI แต่งเองโดยไม่มีคนเซ็น
7. **Blast-Radius Gate**
   migration / auth / payment → expand-and-contract + feature flag + rollback procedure เขียนก่อนแตะโค้ด

---

## 4. Heuristics หน้างาน

- **Rule of Three** — อย่า abstract จนกว่าจะเห็นครั้งที่สาม
- **One-way vs Two-way door** — งานที่ย้อนยาก (schema, public API, ชื่อ field) ต้องคิดเอง 100% งานที่ย้อนง่ายให้ AI เร็วได้เต็มที่
- **"ลบครึ่งหนึ่งแล้วยังผ่าน test"** — ถ้าใช่ โค้ดที่เหลือคือส่วนเกิน
- **อ่าน diff แบบ reviewer ที่ถูกจ่ายเงิน** — ถ้าขี้เกียจอ่าน แปลว่า PR ใหญ่เกิน ไม่ใช่ AI เก่งเกิน

---

## 5. Pre-Ship Checklist (binary Pass/Fail)

ข้อไหน Fail = หยุด ไม่ใช่ "ค่อยแก้ทีหลัง"

- [ ] อธิบายทุกบรรทัดที่จะ merge ได้ โดยไม่ต้องเปิด AI chat
- [ ] ไม่มี abstraction ที่มีผู้ใช้จริงน้อยกว่า 2 จุด
- [ ] ไม่มี import/config/dependency ที่ไม่มีใครอ่านหรือเรียก
- [ ] UI string ทุกตัวผ่านคนเขียน และไม่มีคำใน banned list
- [ ] PR แยก refactor ออกจาก behavior change และ ≤ ~400 LOC ที่ต้องอ่าน
- [ ] ไม่มี try/catch ที่กลืน error โดยไม่ log และไม่มี fallback ที่ซ่อน failure
- [ ] Test จับ behavior ไม่ใช่ implementation (ลองทำ mutation แล้ว test ต้องแดง)
- [ ] migration/auth/payment มี flag + rollback procedure เขียนแล้ว
- [ ] รัน dogfood flow จริงบน device/browser จริง ไม่ใช่แค่ localhost happy path
- [ ] ไม่มี comment ที่บรรยายโค้ด (เหลือแต่ why)

**Canary สำหรับคน**
- [ ] ปล่อยให้คนนอกกลุ่ม 3–5 คนเห็นก่อนสาธารณะ (beta / internal build)
- [ ] เก็บ 1 คำถามที่ตอบไม่ได้ → นั่นคือ bug ที่แท้จริง

---

## 6. หมายเหตุเรื่องตัวเลข

ตัวเลขในเอกสารนี้ (`~300 LOC`, `~400 LOC`, `80%`, `3–5 คน`) เป็น heuristic จากประสบการณ์และการปฏิบัติในอุตสาหกรรม ไม่ใช่ผลวิจัยที่ตรวจสอบแหล่งแล้ว
ถ้าจะอ้างในเอกสารที่ต้องมี citation ให้ตรวจ source จริงก่อน
