# Playbook: verify an agent's done claim

`adlc done-check` checks what an agent says it finished against the repository
state: the diff, the mapped tests, the head pipeline and the base branch.
It is read-only and never closes a card or merges anything.

Exit codes: `0` pass, `1` fail, `2` inconclusive, `3` usage/config error.
`inconclusive` is not a pass: a worker loop must not close the card on it
without a person.

## Setup

Optional mapping file `.adlc/verify.json`:

```json
{
  "testMap": [
    {"paths": ["src/backend/**"], "command": "bun run test:desktop"},
    {"paths": ["packages/ui/**"], "command": "bun run test:ui"}
  ],
  "defaultCommand": "bun run test",
  "timeoutMs": 900000,
  "maxPipelineWaitMs": 0
}
```

If no mapping matches a changed path, `defaultCommand` runs. With neither,
the tests check is `inconclusive`, never a silent pass.

## Example 1: pass

The agent claims `lib/verify.js` and `tests/verify.test.js` changed and the
tests pass:

```sh
adlc done-check --files lib/verify.js,tests/verify.test.js --tests "node tests/verify.test.js"
```

```
Done check: PASS (enforce mode)
  ✔ diff: pass - 2 changed file(s), all accounted for
  ✔ tests: pass - 1 command(s) passed
  ✔ pipeline: pass - pipeline 4f2b1c8a success
  ✔ base: pass - HEAD includes origin/main
```

Exit code `0`. The reviewer may close the card.

## Example 2: fail

The agent claims three files but changed two, and the pipeline is red:

```sh
adlc done-check --issue 217 --files src/a.ts,src/b.ts,src/c.ts --comment
```

```
Done check: FAIL (enforce mode)
  ✖ diff: fail - claimed file(s) not changed: src/c.ts
      next: fix the claim or the change, then re-run
  ✔ tests: pass - 3 command(s) passed
  ✖ pipeline: fail - pipeline failed
      next: fix the pipeline before closing the card
  ✔ base: pass - HEAD includes origin/main
```

Exit code `1`. The card comment is posted (or updated in place, matched by
its `<!-- adlc-verify -->` marker) and the card stays open.

## Example 3: inconclusive

The MR pipeline is still running and `glab` is not authenticated:

```sh
adlc done-check --mr 169
```

```
Done check: INCONCLUSIVE (enforce mode)
  ✔ diff: pass - 5 changed file(s), all accounted for
  ? tests: inconclusive - no test command mapped and no default command
      next: add a mapping to .adlc/verify.json or pass --tests
  ? pipeline: inconclusive - glab unavailable or MR !169 not found
      next: authenticate glab or pass the right --mr
  ✔ base: pass - HEAD includes origin/main
```

Exit code `2`. Wait, fix the runner, or ask the owner; do not close the card.

## Shadow mode and kill switch

- `--mode shadow` prints the same report but always exits `0`, for a trial
  period on one agent before enforcing.
- `ADLC_DONE_CHECK=off` (or `"enabled": false` in the config) exits `0`
  immediately and writes nothing.
