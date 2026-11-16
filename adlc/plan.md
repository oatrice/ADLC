# ADLC Stage 3: Step-by-Step Execution Plan (`plan.md`)

> **Status:** Approved (Ready to Code)  
> **Source Documents:** `adlc/intent.md` (Approved), `adlc/spec.md` (Approved), `adlc/context_layer.md` (Approved)  
> **Target Branch:** `feat/issue-1-adlc-loop-hitl` (Target base: `staging`)  
> **Human Approval Checkpoint:** [X] Approved by Human Lead (oatrice)  

> [!IMPORTANT]
> **GATEKEEPER CHECKPOINT 1:** AI Agent must pause and obtain user approval on this plan before writing implementation code.

---

## 1. Step-by-Step Tasks & Affected Files

### Phase 1: Test Suite Preparation (TDD Red Gate)
- [ ] **Task 1.1:** สร้างชุดทดสอบ Unit Test สำหรับ State Analyzer และ Notifier Dispatcher
  - *File Affected:* `tests/loop_and_notifier.test.js`
  - *Verify:* รัน `node tests/loop_and_notifier.test.js` แล้วพบว่า Fail ตามคาด (ฟังก์ชันยังไม่ได้ implement)

### Phase 2: Core Watcher & Notifier Implementation (SDLC Green Gate)
- [ ] **Task 2.1:** สร้างโมดูล `lib/notifier.js`
  - รองรับ macOS `osascript` notification
  - รองรับ Telegram Bot API (`https://api.telegram.org/bot<TOKEN>/sendMessage`)
  - รองรับ Discord Webhook (`https://discord.com/api/webhooks/...`)
- [ ] **Task 2.2:** สร้างฟังก์ชัน `loopCommand` ใน `bin/adlc`
  - รองรับ `--interval <seconds>` (default: 30)
  - รองรับ `--once` (รันรอบเดียวแล้วออก)
  - รองรับ `--test-notify` (ทดสอบยิง notification)
  - ตรวจจับ State Transition: แจ้งเตือนเมื่อสถานะเปลี่ยนจาก READY เป็น PENDING หรือเมื่อมีคนอนุมัติ
- [ ] **Task 2.3:** อัปเดต CLI Help และ Export functions

### Phase 3: Integration & Verification
- [ ] **Task 3.1:** รัน Unit Test ตรวจสอบว่าผ่าน 100% (Green Phase)
- [ ] **Task 3.2:** ทดสอบรัน `adlc loop --once` และ `adlc loop --test-notify`
- [ ] **Task 3.3:** สรุป `walkthrough.md` และ `manual_verification.md` เพื่อเตรียมเปิด MR เข้าสู่ `staging`

---

## 2. Risk & Impact Analysis
- **Breaking Changes:** 0% (ฟังก์ชันเดิมทั้งหมดใน `bin/adlc` ทำงานได้เหมือนเดิม 100%)
- **Security:** ไม่มีการบันทึกหรือปริ้นต์ Token/Secret ลงใน log หรือ terminal
- **Rollback:** `git revert` คืนสภาพได้ทันที ไม่มี side effect

---

## 3. Human-in-the-loop Checkpoints
- [x] **Checkpoint 1 (Pre-code Approval):** Approved by human lead (oatrice)
- [ ] **Checkpoint 2 (TDD Red Verification):** แสดงผลลัพธ์ว่าเทส Red ก่อนเขียน Implementation
- [ ] **Checkpoint 3 (Final Verification):** ตรวจสอบผลการรันจริงก่อนเปิด MR เข้าสู่ `staging`
