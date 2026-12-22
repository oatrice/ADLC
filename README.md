# ADLC (Agentic Development Life Cycle) Toolkit

[![ADLC Version](https://img.shields.io/badge/ADLC-v0.2.0-blue.svg)](./package.json)
[![Lifecycle](https://img.shields.io/badge/Workflow-Markdown--Driven-success.svg)](#the-markdown-driven-workflow)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](./LICENSE)

ชุดเครื่องมือและแนวทางปฏิบัติมาตรฐานสำหรับ **Agentic Development Life Cycle (ADLC)** บนปรัชญา **Markdown-Driven Workflow** ออกแบบมาเพื่อให้วิศวกรซอฟต์แวร์สามารถสั่งการและควบคุม AI Agent (เช่น Claude Code, Cursor, Windsurf, Antigravity, ChatGPT, Gemini) ให้ทำงานได้อย่างมีทิศทาง ปลอดภัย ไม่ทำลายระบบเดิม และมีระบบวัดผลที่จับต้องได้

$$\Large \text{intent.md} \longrightarrow \text{spec.md} \ \& \ \text{context\_layer.md} \longrightarrow \text{plan.md} \longrightarrow \text{eval\_harness.md}$$

---

## 📑 สารบัญ (Table of Contents)
1. [ปรัชญาและแนวคิดของ ADLC](#-ปรัชญาและแนวคิดของ-adlc)
2. [วงจร 4 ขั้นตอน (Markdown-Driven Workflow)](#-วงจร-4-ขั้นตอน-markdown-driven-workflow)
3. [การแบ่งขอบเขต SDLC vs ADLC (Deterministic vs Probabilistic)](#-การแบ่งขอบเขต-sdlc-vs-adlc)
4. [การจัดการวงจรชีวิต Artifacts (ตามมาตรฐาน AI Agent Artifact Lifecycle)](#-การจัดการวงจรชีวิต-artifacts)
5. [การติดตั้งและใช้งาน CLI (`adlc`)](#-การติดตั้งและใช้งาน-cli-adlc)
6. [กรณีศึกษาจริง (Brownfield & Greenfield Examples)](#-กรณีศึกษาจริง-case-studies)
7. [การเชื่อมต่อกับ AI Editors และ Agents](#-การเชื่อมต่อกับ-ai-editors-และ-agents)

---

## 💡 ปรัชญาและแนวคิดของ ADLC

การพัฒนาซอฟต์แวร์ด้วย AI Agent แตกต่างจาก SDLC ดั้งเดิมอย่างสิ้นเชิง:
- **ปัญหาของ AI ในปัจจุบัน:** หากสั่งงานด้วยข้อความสั้นๆ AI มักจะตัดสินใจแทนเราจนเกินขอบเขต แอบแก้ไขสถาปัตยกรรมเดิม (Architecture Erosion) ลบโค้ดที่มีความเสี่ยง หรือสร้างฟังก์ชันที่ดูเหมือนจะทำงานได้แต่แท้จริงแล้วคือข้อมูลหลอน (Hallucination)
- **หัวใจของ ADLC:** 
  1. **Markdown เป็น State Machine:** ใช้เอกสาร Markdown 4 ขั้นตอนเป็นทั้งหน่วยความจำและตัวควบคุมสถานะ
  2. **Negative Constraints First:** กำหนดขอบเขตข้อห้าม (สิ่งที่ Agent ห้ามทำเด็ดขาด) ตั้งแต่นาทีแรก
  3. **Human-in-the-loop Gatekeeper:** บังคับให้ Agent หยุดรอการอนุมัติแผนงานจากมนุษย์ก่อนแตะต้องโค้ดจริง
  4. **Cost & Latency Guardrails:** คุมงบ Token และเวลาประมวลผลให้อยู่ในกรอบเสมอ

---

## 🔄 วงจร 4 ขั้นตอน (Markdown-Driven Workflow)

| ขั้นตอน | เอกสารกำกับ | หน้าที่และสาระสำคัญ | เกณฑ์การอนุมัติ (Gate) |
| :--- | :--- | :--- | :--- |
| **Stage 1: Intent** | `adlc/intent.md` | ระบุปัญหาที่แท้จริง, ผู้ใช้เป้าหมาย, และขอบเขตข้อห้าม (Strict DO NOT TOUCH) | มนุษย์ตอบคำถาม 3-5 ข้อ และ Sign-off |
| **Stage 2: Spec & Context** | `adlc/spec.md`<br>`adlc/context_layer.md` | ออกแบบ User Stories (Gherkin), Schema/API, สิทธิ์เครื่องมือ (Tool Permissions) และเพดาน Token Budget | สถาปนิกตรวจทานความสอดคล้อง |
| **Stage 3: Plan** | `adlc/plan.md` | แตกงานทีละก้าวแบบ TDD, ประเมินความเสี่ยง, วางแผน Rollback และแบ่งงาน Sub-agents | **ห้ามเขียนโค้ดจนกว่ามนุษย์จะสั่งอนุมัติ** |
| **Stage 4: Evaluation** | `adlc/eval_harness.md` | ชุดทดสอบ 2 ชั้น: Unit Test แบบ Pass/Fail 100% + การประเมินสถานการณ์จำลอง AI 10 เคส | ผลคะแนน $\ge 90\%$ และ Hallucination 0% |

---

## ⚖️ การแบ่งขอบเขต SDLC vs ADLC

หนึ่งในกุญแจสำคัญที่ทำให้ระบบมีความเสถียรระดับ Enterprise คือการแยกตรรกะระบบออกเป็น 2 ระนาบอย่างชัดเจน:

```
┌────────────────────────────────────────────────────────────────────────┐
│                       Deterministic SDLC Gate                          │
│  - ตรรกะคณิตศาสตร์, การคำนวณเวกเตอร์, ฐานข้อมูล, API Routing           │
│  - กฎ: ต้องมี Unit Test ครอบคลุม และต้องได้ผลลัพธ์ Pass/Fail 100%      │
└───────────────────────────────────┬────────────────────────────────────┘
                                    │ Feed validated data
                                    ▼
┌────────────────────────────────────────────────────────────────────────┐
│                       Probabilistic ADLC Gate                          │
│  - การสรุปใจความ, การให้คำแนะนำตามบริบทผู้ใช้, Conversational Nuances  │
│  - กฎ: วัดผลด้วย Eval Harness (Context Grounding >= 90%, 0% False)    │
│  - Fallback: มี Circuit Breaker สลับใช้ Template ทันทีหาก AI ช้า/ไม่ชัวร์│
└────────────────────────────────────────────────────────────────────────┘
```

---

## 📦 การจัดการวงจรชีวิต Artifacts (Artifact Lifecycle)

ตามแนวทาง **AI Agent Artifact Lifecycle Management**:

1. **เอกสารใน `adlc/` คือ Ephemeral Working Memory (กระดาษทด):**
   - ไฟล์อย่าง `plan.md`, `walkthrough.md`, และ `manual_verification.md` มีประโยชน์สูงสุดขณะกำลังพัฒนา
   - ห้ามคอมมิตไฟล์กระดาษทดเหล่านี้เข้ากิ่ง `main` โดยตรงเพื่อป้องกัน Repository Bloat
2. **Merge Request (MR) Description คือปลายทางถาวร:**
   - เมื่อ Agent ทำงานเสร็จ ให้ใช้คำสั่ง `adlc export-mr` เพื่อรวบรวม `walkthrough.md` และขั้นตอนทดสอบ `manual_verification.md` ไปใส่ไว้ในคำอธิบายของ MR ใน GitLab/GitHub
   - ทำให้ Reviewer ตรวจสอบขั้นตอนการรันเทสได้ง่าย โดยไม่ต้องมีไฟล์ตกค้างใน Git Tree
3. **สกัดการตัดสินใจใหญ่เป็น ADR:**
   - การตัดสินใจเชิงสถาปัตยกรรมสำคัญที่เกิดขึ้นระหว่าง ADLC จะถูกสกัดเป็น Architecture Decision Record (ADR) ลงใน `docs/adr/` อย่างเป็นทางการ

---

## 🛠️ การติดตั้งและใช้งาน CLI (`adlc`)

CLI ของ ADLC พัฒนาด้วย Node.js แบบ Zero External Dependency พร้อมใช้งานทันที:

### 1. ติดตั้งหรือรันผ่านคำสั่งย่อ
```bash
# รันผ่าน CLI โดยตรง
./bin/adlc --help

# หรือ Link เข้า Global PATH ของเครื่อง
npm link
```

### 2. สร้างโครงสร้าง ADLC ในโปรเจกต์ใหม่หรือเดิม
```bash
# สำหรับโปรเจกต์เดิม (Brownfield เช่น FonTokMai)
adlc init --target "/path/to/my-project" --type brownfield --name "FonTokMai-Android" --rules

# สำหรับโปรเจกต์ใหม่ (Greenfield)
adlc init --target "./my-new-app" --type greenfield --name "MyNewApp" --rules
```

### 3. ตรวจสอบสถานะการทำงานและจุดตรวจอนุมัติ (Status Check)
```bash
adlc status
```
*ตัวอย่างการแสดงผล:*
```text
Stage 1: Intent [adlc/intent.md]
    Status:      READY
    Checklist:   4/4 items checked

Stage 2: Specification [adlc/spec.md]
    Status:      READY
    Checklist:   5/5 items checked

Stage 3: Execution Plan [adlc/plan.md]
    Status:      PENDING HUMAN SIGN-OFF
    Checklist:   2/8 items checked
```

### 4. ติดตั้ง Git Pre-commit Guard (ป้องกัน AI แก้โค้ดก่อนได้รับอนุมัติ)
```bash
# ติดตั้ง Git Hook ให้รัน adlc guard อัตโนมัติทุกครั้งก่อน git commit
adlc install-hooks

# หรือรันตรวจสอบด้วยตนเอง
adlc guard
```
*ระบบจะบล็อก commit ทันทีหากตรวจพบว่า AI พยายามแก้โค้ดโดยที่มนุษย์ยังไม่ได้ Approve ใน `plan.md` หรือแตะไฟล์ในส่วน Strict DO NOT TOUCH Zones*

### 5. รันชุดประเมินผลอัตโนมัติ (Executable Eval Runner)
```bash
# รันประเมินผลทั้ง 10 Scenarios ใน eval_harness.md และคำนวณ Grounding Score
adlc eval --output eval-report.json
```

### 6. สกัดการตัดสินใจเป็น ADR ถาวร (Auto Distillation)
```bash
# แปลงผลลัพธ์จาก intent + spec + plan + eval เป็น ADR ลงใน docs/adr/ อัตโนมัติ
adlc distill --target . --title "AI Weather Alert Context Engine"
```

### 7. ส่งออกคำอธิบายสำหรับ Merge Request (MR Export)
```bash
# รวม walkthrough.md และ manual_verification.md เป็น MR Description
adlc export-mr --output mr_description.md

# นำไปเปิด Merge Request เข้า staging ได้ทันที
glab mr create --target-branch staging --description "$(cat mr_description.md)"
```

### 8. แยก Workspace สำหรับงานขนาน (Git Worktree Isolation)
เมื่อต้องรัน Agent หลายตัวพร้อมกัน (หรือรีวิวงานขนานกับงานหลัก) ให้แยกแต่ละ pipeline ไปอยู่ใน worktree ของตัวเอง เพื่อไม่ให้ branch, ไฟล์ `adlc/` และ index ปนกัน:

```bash
# ดู worktree ที่มีอยู่ พร้อมสถานะเอกสาร ADLC ของแต่ละตัว
adlc worktree list

# สร้าง worktree ใหม่จาก staging (ค่าเริ่มต้น) ไปที่ .worktrees/<branch>
adlc worktree create feat/9-worktree --base staging

# ระบุตำแหน่งเอง หรือเขียนทับของเดิม
adlc worktree create feat/9-worktree --dir ".worktrees/task-9" --force

# ลบ worktree ที่ไม่ใช้แล้ว (ตามชื่อ branch หรือ path)
adlc worktree clean feat/9-worktree

# ลบ worktree ลูกทั้งหมดในครั้งเดียว (ไม่แตะ worktree หลัก)
adlc worktree clean --all
```

- `adlc worktree create` จะเพิ่ม `.worktrees/` ลง `.gitignore` ให้อัตโนมัติ
- `adlc worktree list` แสดงว่าแต่ละ worktree มี `spec.md`, `plan.md`, `review.md` และผ่านการรีวิวหรือยัง
- หลังสร้างเสร็จ ให้ `cd` เข้า worktree นั้นแล้วรัน `adlc init` เพื่อเริ่มลูป ADLC แยกอิสระ
- Worktree หลัก (repo root) จะไม่ถูกสลับ branch — งานที่ค้างอยู่จึงไม่ปนกัน

### 9. รีวิวเอกสารด้วย Sub-agent อิสระ (adlc-doc-reviewer)
`skills/adlc-doc-reviewer/SKILL.md` คือ skill สำหรับ Agent รีวิวแบบ **Adversarial System Architect** ที่มี context ใหม่ ไม่ใช่ Agent ตัวที่เขียนแผนเอง:

```bash
# ติดตั้ง skill เข้า Antigravity CLI
cp -R skills/adlc-doc-reviewer ~/.gemini/antigravity-cli/skills/
```

- ใช้ที่ **Stage 3 Checkpoint 1** (ก่อนมนุษย์อนุมัติ `plan.md`) โดยเฉพาะงาน brownfield หรือ Greenfield ที่ซับซ้อน
- ชี้เป้า worktree ที่ต้องการตรวจด้วย `--target .worktrees/<branch>/` หรือ `--worktree <path>`
- ผลลัพธ์เขียนที่ `adlc/review.md` ใน worktree นั้น และติ๊ก `- [x] **Reviewed by AI Architect**` ใน `plan.md` เมื่อผ่าน
- ถ้าไม่ผ่าน จะคืนสถานะ `REVISION_REQUIRED` และไม่แตะโค้ด implementation
- Prompt สำเร็จรูปสำหรับเรียกใช้อยู่ใน [`prompts/05_worktree_subagent_review_prompt.md`](./prompts/05_worktree_subagent_review_prompt.md)

### 10. ตรวจคำอ้างว่า "งานเสร็จ" ด้วยหลักฐานจริง (Done-Claim Check)
`adlc done-check` ตรวจคำอ้างของ Agent กับสถานะจริงของ repo: ไฟล์ที่อ้างว่าเปลี่ยน, เทสต์ที่ผูกไว้, pipeline ของ head SHA และ base branch โดยไม่เขียนอะไรลง repo และไม่ปิดการ์ดหรือ merge เอง:

```bash
# ตรวจว่าไฟล์ที่อ้างเปลี่ยนจริง และเทสต์ผ่าน
adlc done-check --files lib/verify.js,tests/verify.test.js --tests "node tests/verify.test.js"

# ตรวจ MR ของ branch นี้ พร้อมคอมเมนต์ลงการ์ด #217 (อัปเดตคอมเมนต์เดิมแทนการโพสต์ซ้ำ)
adlc done-check --issue 217 --mr 169 --comment

# โหมดลอง (รายงานอย่างเดียว ไม่เปลี่ยน exit code) และสวิตช์ปิด
adlc done-check --mode shadow
ADLC_DONE_CHECK=off adlc done-check
```

| ผล | Exit | ความหมาย |
| --- | --- | --- |
| pass | 0 | ทุกด่านผ่าน ปิดการ์ด/merge ได้ |
| fail | 1 | ไฟล์ที่อ้างไม่เปลี่ยน มีไฟล์เปลี่ยนไม่ถูกอ้าง หรือเทสต์/pipeline แดง |
| inconclusive | 2 | ตรวจไม่ได้ (ไม่มี MR, glab ใช้ไม่ได้, ไม่มี mapping, ถูก skip) ห้ามถือว่าผ่าน |

- ค่าที่ผูกเทสต์ตั้งได้ที่ `.adlc/verify.json` (`testMap`, `defaultCommand`, `timeoutMs`)
- รายงาน JSON schema `adlc.verify/1` อยู่ที่ `adlc/verify-report.json`
- รายละเอียดและตัวอย่างครบ 3 แบบ (pass / fail / inconclusive) อยู่ที่ [`docs/playbooks/verify-done-claims.md`](./docs/playbooks/verify-done-claims.md) และ skill [`skills/adlc-done-check`](./skills/adlc-done-check/SKILL.md)
- คำสั่ง `adlc verify` เดิม (HITL evidence dispatch) ยังทำงานเหมือนเดิม ไม่ถูกแทนที่

---

## 📂 กรณีศึกษาจริง (Case Studies)

โปรเจกต์นี้มีตัวอย่างการประยุกต์ใช้งานจริงให้ศึกษาในโฟลเดอร์ [`examples/`](./examples/):

1. **[Brownfield Case Study: FonTokMai (`examples/brownfield-fontokmai/`)](./examples/brownfield-fontokmai/):**
   - การเพิ่มฟีเจอร์ AI Nowcasting บนแอปเรดาร์ฝน `FonTokMai-Android` โดยเคารพสถาปัตยกรรม On-device ตาม **ADR-0002**
   - ข้อห้ามเข้มงวด: ห้ามแตะต้อง `RadarTileEngine.kt` และห้ามแก้ Schema SQLite เดิม
   - ตัวอย่างการสกัดผลลัพธ์เป็น [ADR-0004](./examples/brownfield-fontokmai/fontokmai-docs-adr/0004-ai-nowcasting-engine.md)
2. **[Greenfield Case Study: RainWise (`examples/greenfield-smart-alert/`)](./examples/greenfield-smart-alert/):**
   - การสร้างบริการพยากรณ์อากาศแจ้งเตือนรายวันบน Cloud Run ตั้งแต่เริ่มต้น
   - ออกแบบตามกฎ Fast Webhook Response ($< 200\text{ ms}$) และคุมต้นทุนต่อครั้งไม่เกิน $\$0.0005$

---

## 🤖 การเชื่อมต่อกับ AI Editors และ Agents

ในโฟลเดอร์ [`rules/`](./rules/) และ [`prompts/`](./prompts/) ได้จัดเตรียมการตั้งค่าพร้อมใช้สำหรับทุกเครื่องมือ:

- **Claude Code CLI:** คัดลอก [`rules/CLAUDE.md`](./rules/CLAUDE.md) ไปไว้ที่ Root ของโปรเจกต์คุณ
- **Cursor IDE:** คัดลอก [`rules/.cursorrules`](./rules/.cursorrules) ไปไว้ที่ Root
- **Windsurf IDE:** คัดลอก [`rules/.windsurfrules`](./rules/.windsurfrules) ไปไว้ที่ Root
- **Universal Agents:** ไฟล์ [`rules/AGENTS.md`](./rules/AGENTS.md) ครอบคลุมทั้ง TDD, กฎการแตก Branch เข้า `staging`, และ Fast Webhook Pattern
- **Antigravity Skill:** ติดตั้ง [`skills/adlc/SKILL.md`](./skills/adlc/SKILL.md) เพื่อให้ Agent ใน Antigravity ดำเนินการตามลูป ADLC โดยอัตโนมัติ
- **Sub-agent Reviewer Skill:** ติดตั้ง [`skills/adlc-doc-reviewer/SKILL.md`](./skills/adlc-doc-reviewer/SKILL.md) เพื่อให้ Agent รีวิวเอกสารแบบ adversarial ใน worktree แยก ก่อนมนุษย์อนุมัติแผน

---

## 📄 License
MIT License - ดูรายละเอียดในไฟล์ [LICENSE](./LICENSE)
