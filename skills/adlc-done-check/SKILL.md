---
name: adlc-done-check
description: "Verify an agent's done claim before a card is closed: run adlc done-check to compare the claim with the diff, mapped tests, head pipeline and base branch, then read the verdict (pass / fail / inconclusive) and decide whether to close, fix, or ask the owner."
risk: safe
source: user
date_added: "2026-12-22"
---

# ADLC Done-Claim Check Skill

Use this skill when an agent says a card is done, before you close the card,
mark it merged, or report success to the owner.

## When to run

- The agent posted "done" but the card is still open.
- Before merging an MR that claims to fix an issue.
- After a rebase or a new push, because the pipeline result is pinned to the
  head SHA.

## How to run

```sh
adlc done-check --issue <n> --files <claimed files> [--tests "<cmd>"]
```

- `--files` is the set the claim says changed. Omit it only when you trust
  "everything changed is claimed".
- `--uncommitted` adds working-tree changes (default ignores them).
- `--mr <iid>` checks that MR's head pipeline; without it, the MR of the
  current branch is looked up.
- `--mode shadow` reports only; `--mode enforce` (default) sets the exit code.
- `--comment` posts one issue comment and updates it in place next time.

## How to read the verdict

| Verdict | Exit | What it means | What you do |
| --- | --- | --- | --- |
| pass | 0 | Every check passed | Close the card or merge |
| fail | 1 | A claimed file did not change, an unclaimed file changed, a test or the pipeline failed | Send the reason back to the agent, keep the card open |
| inconclusive | 2 | A check could not run (no MR, glab down, no test mapping, skipped, timeout) | Fix the runner or ask the owner; never close on this |

Rules: never treat `inconclusive` as a pass, never close a card yourself
without the owner's approval, and never merge your own work. The report is at
`adlc/verify-report.json` (JSON schema `adlc.verify/1`).
