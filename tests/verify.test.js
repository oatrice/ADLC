/**
 * TDD Unit Tests for ADLC Done-Claim Verifier (lib/verify.js)
 */

const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execSync } = require('child_process');

const verify = require('../lib/verify');

console.log('Running ADLC Done-Claim Verifier Tests...\n');

function git(cwd, command) {
  return execSync(`git ${command}`, { cwd, encoding: 'utf8' });
}

function makeRepo(files = { 'a.txt': 'a', 'b.txt': 'b', 'c.txt': 'c' }) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'adlc-verify-'));
  execSync('git init -b main', { cwd: dir });
  execSync('git config user.email test@example.com && git config user.name Test', { cwd: dir });
  for (const [file, content] of Object.entries(files)) {
    fs.writeFileSync(path.join(dir, file), content);
  }
  execSync('git add -A && git commit -m init', { cwd: dir });
  return dir;
}

function commitAll(cwd, message) {
  execSync(`git add -A && git commit -m ${JSON.stringify(message)}`, { cwd });
}

function cleanup(dir) {
  try {
    fs.rmSync(dir, { recursive: true, force: true });
  } catch (err) {
    // ignore
  }
}

// Fake runner: canned responses for matching command substrings, real git otherwise.
// Default: no MR, so no test ever touches the network.
function fakeRunner(canned = {}, extra = {}) {
  return (command, options) => {
    for (const key of Object.keys(canned)) {
      if (command.includes(key)) return canned[key];
    }
    if (command.startsWith('glab ')) return { status: 0, stdout: '[]', stderr: '' };
    if (extra.throwOn && command.includes(extra.throwOn)) throw new Error('boom');
    return verify.defaultRunCommand(command, options);
  };
}

function findCheck(report, name) {
  return report.checks.find((c) => c.name === name);
}

async function main() {
  // =====================================================================
  // Test 1: diff fails when a claimed file is untouched, passes when it matches
  // =====================================================================
  {
    const repo = makeRepo();
    try {
      git(repo, 'checkout -b feature');
      fs.writeFileSync(path.join(repo, 'b.txt'), 'b2');
      commitAll(repo, 'change b');

      const ok = await verify.runVerify({ cwd: repo, files: ['b.txt'], json: false }, { runCommand: fakeRunner() });
      assert.strictEqual(findCheck(ok.report, 'diff').status, 'pass', 'claimed changed file should pass');

      const bad = await verify.runVerify({ cwd: repo, files: ['a.txt'], json: false }, { runCommand: fakeRunner() });
      assert.strictEqual(findCheck(bad.report, 'diff').status, 'fail', 'claimed untouched file should fail');
      assert.ok(/a\.txt/.test(findCheck(bad.report, 'diff').reason), 'reason should name the file');

      console.log('  ✔ Test 1 passed: diff claim vs changed set');
    } finally {
      cleanup(repo);
    }
  }

  // =====================================================================
  // Test 2: diff fails when a tracked file changed but was not claimed
  // =====================================================================
  {
    const repo = makeRepo();
    try {
      git(repo, 'checkout -b feature');
      fs.writeFileSync(path.join(repo, 'b.txt'), 'b2');
      fs.writeFileSync(path.join(repo, 'c.txt'), 'c2');
      commitAll(repo, 'change b and c');

      const res = await verify.runVerify({ cwd: repo, files: ['b.txt'], json: false }, { runCommand: fakeRunner() });
      const diff = findCheck(res.report, 'diff');
      assert.strictEqual(diff.status, 'fail');
      assert.ok(/c\.txt/.test(diff.reason), 'unclaimed file should be named');

      console.log('  ✔ Test 2 passed: unclaimed tracked change fails');
    } finally {
      cleanup(repo);
    }
  }

  // =====================================================================
  // Test 3: --uncommitted includes working-tree changes; default ignores them
  // =====================================================================
  {
    const repo = makeRepo();
    try {
      fs.writeFileSync(path.join(repo, 'a.txt'), 'a2');

      const without = await verify.runVerify({ cwd: repo, files: ['a.txt'], json: false }, { runCommand: fakeRunner() });
      assert.strictEqual(findCheck(without.report, 'diff').status, 'fail', 'working tree change should be ignored by default');

      const withFlag = await verify.runVerify({ cwd: repo, files: ['a.txt'], uncommitted: true, json: false }, { runCommand: fakeRunner() });
      assert.strictEqual(findCheck(withFlag.report, 'diff').status, 'pass', 'working tree change should count with --uncommitted');

      console.log('  ✔ Test 3 passed: --uncommitted toggles working-tree changes');
    } finally {
      cleanup(repo);
    }
  }

  // =====================================================================
  // Test 4: tests pass on 0, fail on non-zero, inconclusive when not found
  // =====================================================================
  {
    const cwd = process.cwd();
    const runnerFor = (result) => () => result;

    const pass = verify.checkTests({ cwd, commands: ['run ok'], runCommand: runnerFor({ status: 0, stdout: '', stderr: '' }), timeoutMs: 0 });
    assert.strictEqual(pass.status, 'pass');

    const fail = verify.checkTests({ cwd, commands: ['run bad'], runCommand: runnerFor({ status: 1, stdout: '', stderr: 'assertion failed' }), timeoutMs: 0 });
    assert.strictEqual(fail.status, 'fail');

    const missing = verify.checkTests({
      cwd,
      commands: ['run nope'],
      runCommand: runnerFor({ status: 127, stdout: '', stderr: 'sh: run: command not found' }),
      timeoutMs: 0,
    });
    assert.strictEqual(missing.status, 'inconclusive');

    const timeout = verify.checkTests({
      cwd,
      commands: ['run slow'],
      runCommand: runnerFor({ status: 1, stdout: '', stderr: '', error: 'TIMEOUT' }),
      timeoutMs: 10,
    });
    assert.strictEqual(timeout.status, 'inconclusive');

    console.log('  ✔ Test 4 passed: tests statuses (0 / non-zero / not found / timeout)');
  }

  // =====================================================================
  // Test 5: pipeline maps success/failed/running/canceled
  // =====================================================================
  {
    const cwd = process.cwd();
    const pipelineFor = (status) => ({
      'glab mr view': { status: 0, stdout: JSON.stringify({ head_pipeline: { status, sha: 'abc123' } }), stderr: '' },
    });

    const success = verify.checkPipeline({ cwd, mr: 7, head: 'abc123', runCommand: fakeRunner(pipelineFor('success')) });
    assert.strictEqual(success.status, 'pass');

    const failed = verify.checkPipeline({ cwd, mr: 7, head: 'abc123', runCommand: fakeRunner(pipelineFor('failed')) });
    assert.strictEqual(failed.status, 'fail');

    const running = verify.checkPipeline({ cwd, mr: 7, head: 'abc123', runCommand: fakeRunner(pipelineFor('running')) });
    assert.strictEqual(running.status, 'inconclusive');

    const canceled = verify.checkPipeline({ cwd, mr: 7, head: 'abc123', runCommand: fakeRunner(pipelineFor('canceled')) });
    assert.strictEqual(canceled.status, 'fail');

    const otherSha = verify.checkPipeline({ cwd, mr: 7, head: 'def456', runCommand: fakeRunner(pipelineFor('success')) });
    assert.strictEqual(otherSha.status, 'inconclusive', 'pipeline of another commit is inconclusive');

    console.log('  ✔ Test 5 passed: pipeline status mapping');
  }

  // =====================================================================
  // Test 6: no MR -> pipeline inconclusive, not pass
  // =====================================================================
  {
    const repo = makeRepo();
    try {
      const res = await verify.runVerify({ cwd: repo, json: false, skipTests: true }, { runCommand: fakeRunner() });
      const pipeline = findCheck(res.report, 'pipeline');
      assert.strictEqual(pipeline.status, 'inconclusive');
      assert.ok(/no MR/i.test(pipeline.reason));

      console.log('  ✔ Test 6 passed: no MR is inconclusive');
    } finally {
      cleanup(repo);
    }
  }

  // =====================================================================
  // Test 7: overall verdict precedence fail > inconclusive > pass
  // =====================================================================
  {
    assert.strictEqual(verify.aggregateVerdict([{ status: 'pass' }, { status: 'pass' }]), 'pass');
    assert.strictEqual(verify.aggregateVerdict([{ status: 'pass' }, { status: 'inconclusive' }]), 'inconclusive');
    assert.strictEqual(verify.aggregateVerdict([{ status: 'inconclusive' }, { status: 'fail' }]), 'fail');
    assert.strictEqual(verify.aggregateVerdict([{ status: 'fail' }, { status: 'pass' }]), 'fail');
    console.log('  ✔ Test 7 passed: verdict precedence');
  }

  // =====================================================================
  // Test 8: shadow mode never exits 1 or 2
  // =====================================================================
  {
    const repo = makeRepo();
    try {
      git(repo, 'checkout -b feature');
      fs.writeFileSync(path.join(repo, 'b.txt'), 'b2');
      commitAll(repo, 'change b');

      const res = await verify.runVerify({ cwd: repo, files: ['a.txt'], mode: 'shadow', json: false }, { runCommand: fakeRunner() });
      assert.strictEqual(res.report.verdict, 'fail');
      assert.strictEqual(res.report.mode, 'shadow');
      assert.strictEqual(res.exitCode, 0, 'shadow must not exit 1/2');

      console.log('  ✔ Test 8 passed: shadow reports only');
    } finally {
      cleanup(repo);
    }
  }

  // =====================================================================
  // Test 9: ADLC_DONE_CHECK=off exits 0 and writes nothing
  // =====================================================================
  {
    const repo = makeRepo();
    const jsonPath = path.join(repo, 'should-not-exist.json');
    try {
      const res = await verify.runVerify(
        { cwd: repo, json: jsonPath },
        { runCommand: fakeRunner(), env: { ADLC_DONE_CHECK: 'off' } }
      );
      assert.strictEqual(res.exitCode, 0);
      assert.strictEqual(res.disabled, true);
      assert.strictEqual(res.report, null);
      assert.strictEqual(fs.existsSync(jsonPath), false, 'kill switch must write nothing');

      console.log('  ✔ Test 9 passed: kill switch is inert');
    } finally {
      cleanup(repo);
    }
  }

  // =====================================================================
  // Test 10: JSON report validates against adlc.verify/1
  // =====================================================================
  {
    const repo = makeRepo();
    const jsonPath = path.join(repo, '..', `adlc-verify-report-${Date.now()}.json`);
    try {
      const res = await verify.runVerify({ cwd: repo, json: jsonPath }, { runCommand: fakeRunner() });
      const saved = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));
      assert.strictEqual(saved.schema, 'adlc.verify/1');
      assert.ok(verify.validateReport(saved), 'report must validate');
      assert.deepStrictEqual(Object.keys(saved).sort(), ['checks', 'durationMs', 'mode', 'schema', 'skipped', 'startedAt', 'task', 'verdict']);
      assert.strictEqual(res.jsonPath, jsonPath);

      console.log('  ✔ Test 10 passed: JSON schema');
    } finally {
      cleanup(repo);
      fs.rmSync(jsonPath, { force: true });
    }
  }

  // =====================================================================
  // Test 11: a checker exception is inconclusive, never pass
  // =====================================================================
  {
    const cwd = process.cwd();
    const throwing = () => {
      throw new Error('runner exploded');
    };
    const tests = verify.checkTests({ cwd, commands: ['run x'], runCommand: throwing, timeoutMs: 0 });
    assert.strictEqual(tests.status, 'inconclusive');
    assert.ok(/checker error/.test(tests.reason));

    const pipeline = verify.checkPipeline({ cwd, mr: 1, head: null, runCommand: throwing });
    assert.strictEqual(pipeline.status, 'inconclusive');

    console.log('  ✔ Test 11 passed: exceptions fail closed');
  }

  // =====================================================================
  // Test 12: a chatty command is not killed at Node's 1 MB default buffer
  // =====================================================================
  {
    const res = verify.defaultRunCommand(
      `node -e "process.stderr.write('x'.repeat(2*1024*1024)); process.stdout.write('done')"`,
      { cwd: process.cwd(), timeoutMs: 60000 }
    );
    assert.strictEqual(res.error, null, 'must not hit ENOBUFS');
    assert.strictEqual(res.status, 0);
    assert.match(res.stdout, /done/);
    assert.ok(res.stderr.length >= 2 * 1024 * 1024, 'full stderr is captured');

    console.log('  ✔ Test 12 passed: large output is not truncated into a failure');
  }

  console.log('\nAll ADLC Done-Claim Verifier tests passed.\n');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
