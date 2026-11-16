# ADLC Stage 3.5: Worktree & Sub-Agent Architectural Review Prompt

Prompt สำหรับสั่งการ AI Agent ให้สร้าง isolated workspace ด้วย **Git Worktree** ร่างเอกสาร **ADLC (Stage 1-3)** และเรียก **Sub-Agent** แยก context เข้ามารีวิวแผนงานแบบ Adversarial ก่อนเริ่มเขียนโค้ดจริง

---

## ต้นฉบับ Prompt สำหรับคัดลอกไปสั่ง Agent:

```markdown
เป้าหมาย: พัฒนาฟีเจอร์ <FEATURE_NAME> บน Worktree แยก พร้อมทำ ADLC Docs (Stage 1-3) และส่ง Sub-agent ไปรีวิวแผนงานแบบ Adversarial ก่อนเริ่มเขียนโค้ด

ทำตามลำดับขั้นตอนต่อไปนี้อย่างเคร่งครัด:

---

### ขั้นที่ 1: สร้าง Isolated Workspace ด้วย Skill `using-git-worktrees`
1. ตรวจสอบว่า `.worktrees/` อยู่ใน `.gitignore` หรือยัง (ถ้ายัง ให้เพิ่มและ commit)
2. สร้าง worktree ใหม่จากฐาน `staging`:
   ```bash
   git worktree add .worktrees/feat-<ISSUE_ID>-<SLUG> -b feat/<ISSUE_ID>-<SLUG> origin/staging
   ```
3. ติดตั้ง Dependencies และรันเทสเพื่อยืนยัน Clean Baseline ใน worktree นั้น

---

### ขั้นที่ 2: ร่างเอกสาร ADLC Lifecycle (Author Role)
เข้าไปที่โฟลเดอร์ worktree และสร้างเอกสาร Stage 1 ถึง 3:
```bash
cd .worktrees/feat-<ISSUE_ID>-<SLUG>
adlc init
```
1. **Stage 1 (`adlc/intent.md`)**: ระบุ Problem statement, Business context, และ User impact
2. **Stage 2 (`adlc/spec.md`)**: ระบุ Architecture, API contracts, และ Do-Not-Touch zones
3. **Stage 3 (`adlc/plan.md`)**: วางแผนงานแบบ TDD (Red-Green-Refactor) พร้อม Checkpoint 1 (รออนุมัติ)

---

### ขั้นที่ 3: ส่ง Sub-Agent มารีวิวเอกสาร (Reviewer Role)
เรียก Sub-agent ใหม่ขึ้นมาแยก context (Role: `Adversarial Architectural Reviewer`):
- **เป้าหมายของ Sub-agent**:
  1. เข้าไปอ่าน `adlc/spec.md` และ `adlc/plan.md` ใน `.worktrees/feat-<ISSUE_ID>-<SLUG>/`
  2. เปิดดูโค้ดจริงใน worktree นั้นเพื่อตรวจสอบความสอดคล้อง (ตรวจ Breaking changes, Dependency conflicts, Missing test edge cases)
  3. เขียนรายงานผลการประเมินลงใน `.worktrees/feat-<ISSUE_ID>-<SLUG>/adlc/review.md`:
     - **Strengths**: จุดที่แผนงานทำได้ดี
     - **Risks & Blind Spots**: จุดเสี่ยงหรือเคสที่ยังไม่ได้คิด
     - **Recommendation**: `APPROVED` หรือ `REVISION_REQUIRED`
  4. หากผ่าน ให้ติ๊ก: `[x] **Reviewed by AI Architect**` ใน `adlc/plan.md`

---

### ขั้นที่ 4: แจ้งเตือน Human Lead (HITL Gate)
เมื่อ Sub-agent รีวิวเสร็จ ให้รันคำสั่งแจ้งเตือนเพื่อขออนุมัติจากมนุษย์:
```bash
adlc verify --target .worktrees/feat-<ISSUE_ID>-<SLUG> --html
```
- **ข้อกำหนดสำคัญ**: ห้ามเริ่มเขียนโค้ด Implementation จนกว่า Human Lead จะ Sign-off Checkpoint 1 ใน `plan.md`
```

---

## คำแนะนำการใช้งาน
1. **Claude Code / Cursor / Windsurf / Antigravity**: คัดลอกบล็อกคำสั่งด้านบนไปใส่ใน Session แล้วแทนที่ `<FEATURE_NAME>`, `<ISSUE_ID>`, `<SLUG>`
2. **เรียกดูผ่าน CLI**:
   ```bash
   adlc prompts 5
   ```
