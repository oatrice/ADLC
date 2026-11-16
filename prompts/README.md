# ADLC Core Prompt Library

รวมชุด Prompt มาตรฐาน 4 ตัว สำหรับการขับเคลื่อนวงจร **Agentic Development Life Cycle (ADLC)** ด้วยกระบวนการ **Markdown-Driven Workflow**:

$$\text{intent.md} \longrightarrow \text{spec.md} \ \& \ \text{context\_layer.md} \longrightarrow \text{plan.md} \longrightarrow \text{eval\_harness.md}$$

---

## สารบัญ Prompt
| ไฟล์ | ขั้นตอน | หน้าที่หลัก | สิ่งที่ส่งมอบ (Artifacts) |
| :--- | :--- | :--- | :--- |
| [`01_intent_prompt.md`](./01_intent_prompt.md) | **Stage 1: Intent** | แปลงไอเดีย/ปัญหาเป็นเป้าหมายและข้อห้าม (Constraints) | `adlc/intent.md` |
| [`02_spec_and_context_prompt.md`](./02_spec_and_context_prompt.md) | **Stage 2: Specification** | ออกแบบสถาปัตยกรรม, ขอบเขต SDLC vs ADLC, และคลัง Tools | `adlc/spec.md`, `adlc/context_layer.md` |
| [`03_plan_prompt.md`](./03_plan_prompt.md) | **Stage 3: Plan** | วางแผนงานละเอียดยิบ พร้อมจุดหยุดรออนุมัติ (Gatekeeper) | `adlc/plan.md` |
| [`04_eval_harness_prompt.md`](./04_eval_harness_prompt.md) | **Stage 4: Evaluation** | สร้างชุดทดสอบ 2 ชั้น (Deterministic + Probabilistic) | `adlc/eval_harness.md` |
| [`05_worktree_subagent_review_prompt.md`](./05_worktree_subagent_review_prompt.md) | **Stage 3.5: Worktree & Review** | สร้าง Isolated Worktree (`adlc worktree`) และส่ง Sub-Agent รีวิว (`adlc-doc-reviewer`) | `.worktrees/*/adlc/review.md` |

---

## วิธีการใช้งานร่วมกับ AI Tools ต่างๆ

### 1. Claude Code CLI
```bash
# รันทีละขั้นตอนผ่าน CLI
claude "ทำตามคำสั่งใน prompts/01_intent_prompt.md สำหรับโปรเจกต์นี้"
```

### 2. Cursor / Windsurf
- คัดลอกเนื้อหาใน `prompts/01_intent_prompt.md` วางลงใน Composer หรือ Chat พร้อมแนบ `@README.md` หรือโค้ดที่มีอยู่
- เมื่อ AI สร้างไฟล์ใน `/adlc/` แล้ว มนุษย์ตรวจสอบและอนุมัติใน Chat ก่อนสั่งรัน Prompt ถัดไป

### 3. Antigravity Agent
- ติดตั้ง Skill `adlc` และเรียกใช้งานโดยตรง:
  ```markdown
  /adlc start
  ```
