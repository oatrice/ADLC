# ADLC Stage 3.5: Worktree & Sub-Agent Architectural Review Prompt

Prompt สำหรับสั่งการ AI Agent ให้สร้าง isolated workspace ด้วยคำสั่ง **`adlc worktree`** (ผสานกับ Skill **`using-git-worktrees`**), ร่างเอกสาร **ADLC (Stage 1-3)**, และเรียก **Sub-Agent** แยก Context ด้วย Skill **`adlc-doc-reviewer`** มารีวิวแผนงานแบบ Adversarial ก่อนเริ่มเขียนโค้ดจริง

---

## ต้นฉบับ Prompt สำหรับคัดลอกไปสั่ง Agent:

```markdown
เป้าหมาย: พัฒนาฟีเจอร์ <FEATURE_NAME> บน Worktree แยก พร้อมทำ ADLC Docs (Stage 1-3) และส่ง Sub-agent รีวิวแผนงานแบบ Adversarial ก่อนเริ่มเขียนโค้ด

ทำตามลำดับขั้นตอนต่อไปนี้อย่างเคร่งครัด:

---

### ขั้นที่ 1: สร้าง Isolated Workspace ด้วย `adlc worktree` (หรือ Skill `using-git-worktrees`)
1. สร้าง worktree ใหม่จากฐาน `staging` โดยตรง (ระบบจะตรวจและลงทะเบียน `.worktrees/` ใน `.gitignore` อัตโนมัติ):
   ```bash
   adlc worktree create feat/<ISSUE_ID>-<SLUG> --base staging
   ```
2. สลับเข้าไปที่โฟลเดอร์ worktree:
   ```bash
   cd .worktrees/feat-<ISSUE_ID>-<SLUG>
   ```
3. ติดตั้ง Dependencies และรันเทสเพื่อยืนยัน Clean Baseline ใน worktree นั้น:
   ```bash
   npm test
   ```

---

### ขั้นที่ 2: ร่างเอกสาร ADLC Lifecycle (Author Role)
สร้างเอกสาร Stage 1 ถึง 3 ใน worktree:
```bash
adlc init
```
1. **Stage 1 (`adlc/intent.md`)**: ระบุ Problem statement, Business context, และ Negative Constraints (DO NOT TOUCH zones)
2. **Stage 2 (`adlc/spec.md`)**: ระบุ Architecture, API contracts, และ Do-Not-Touch boundaries
3. **Stage 3 (`adlc/plan.md`)**: วางแผนงานแบบ TDD (Red-Green-Refactor) พร้อมระบุ:
   - `- [ ] **Reviewed by AI Architect**` (สำหรับ Sub-agent)
   - `- [ ] **Checkpoint 1 (Human Lead Approval)**` (รอการอนุมัติ)

---

### ขั้นที่ 3: ส่ง Sub-Agent มารีวิวเอกสารด้วย Skill `adlc-doc-reviewer` (Reviewer Role)
เรียก Sub-agent ใหม่ขึ้นมาแยก Context (Role: `Adversarial Architectural Reviewer`, Skill: `adlc-doc-reviewer`):
```markdown
/skill adlc-doc-reviewer
รีวิวเอกสาร ADLC ใน worktree: .worktrees/feat-<ISSUE_ID>-<SLUG>
```
- **ข้อกำหนดของ Sub-agent (5-Pillar Audit)**:
  1. ตรวจสอบขอบเขตว่าไม่ละเมิด DO-NOT-TOUCH zones ใน `intent.md`
  2. เปิดดูโค้ดจริงใน worktree เพื่อยืนยันว่าไม่มี hallucinated methods/types/dependencies
  3. ตรวจสอบความครบถ้วนของ TDD Edge Cases (Timeouts, Errors, Fallback circuit breakers)
  4. ตรวจสอบ Breaking Changes และแผนการ Rollback
  5. บันทึกผลการประเมินลงใน `.worktrees/feat-<ISSUE_ID>-<SLUG>/adlc/review.md`
- **การ Sign-off**:
  - หากผ่านเกณฑ์ (APPROVED): ติ๊ก `- [x] **Reviewed by AI Architect**` ใน `plan.md`
  - หากต้องแก้ไข (REVISION_REQUIRED): ให้คงเป็น `- [ ]` พร้อมระบุ Action Items ชัดเจนใน `review.md`

---

### ขั้นที่ 4: ตรวจสอบสถานะภาพรวมและแจ้งเตือน Human Lead (HITL Gate)
1. รันตรวจสอบสถานะ worktree จาก root repository:
   ```bash
   adlc worktree list
   # ตรวจสอบว่าขึ้นสถานะ: [spec✔] [plan✔] [AI Architect Approved✔]
   ```
2. รันคำสั่งแจ้งเตือนเพื่อขออนุมัติจากมนุษย์ (เปิด Quick Look หรือรายงาน HTML):
   ```bash
   adlc verify --target .worktrees/feat-<ISSUE_ID>-<SLUG> --html --open
   ```
3. **ข้อกำหนดสำคัญ**: ห้ามเริ่มเขียนโค้ด Implementation จนกว่า Human Lead จะ Sign-off Checkpoint 1 ใน `plan.md`

---

### ขั้นที่ 5: ทำความสะอาด Worktree เมื่อรวมโค้ดเสร็จ (Cleanup)
หลังเปิด PR และ merge เข้า `staging` เรียบร้อยแล้ว ทำความสะอาด worktree:
```bash
adlc worktree clean feat/<ISSUE_ID>-<SLUG>
```
```

---

## คำแนะนำการใช้งาน
1. **Claude Code / Cursor / Windsurf / Antigravity**: คัดลอกบล็อกคำสั่งด้านบนไปใส่ใน Session แล้วแทนที่ `<FEATURE_NAME>`, `<ISSUE_ID>`, `<SLUG>`
2. **เรียกดูผ่าน CLI**:
   ```bash
   adlc prompts 5
   ```
3. **Skills ที่เกี่ยวข้อง**:
   - `adlc`: สำหรับ Orchestration และคำสั่ง CLI (`adlc worktree`, `adlc verify`)
   - `adlc-doc-reviewer`: สวมบทบาท Sub-agent สถาปนิกตรวจสอบเอกสารแบบ Adversarial
   - `using-git-worktrees`: รูปแบบมาตรฐานการแยก Workspace ในระดับ Git
