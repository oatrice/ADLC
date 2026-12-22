/**
 * ADLC Done-Claim Verifier
 * Checks an agent's "done" claim against repository state: diff, tests, pipeline, base.
 * Read-only on the repo: no writes, no branch changes, no merge, no issue close.
 */

const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const SCHEMA = 'adlc.verify/1';
const COMMENT_MARKER = '<!-- adlc-verify -->';

class UsageError extends Error {
  constructor(message) {
    super(message);
    this.name = 'UsageError';
  }
}

// ---------------------------------------------------------------------------
// Arguments and config
// ---------------------------------------------------------------------------

function defaultOptions() {
  return {
    cwd: null,
    issue: null,
    mr: null,
    base: null,
    files: [],
    tests: [],
    fullSuite: false,
    uncommitted: false,
    mode: 'enforce',
    json: null,
    comment: false,
    config: null,
    skipTests: false,
    skipPipeline: false,
  };
}

const BOOLEAN_FLAGS = {
  '--full-suite': 'fullSuite',
  '--uncommitted': 'uncommitted',
  '--comment': 'comment',
  '--skip-tests': 'skipTests',
  '--skip-pipeline': 'skipPipeline',
};

const VALUE_FLAGS = {
  '--issue': 'issue',
  '--mr': 'mr',
  '--base': 'base',
  '--json': 'json',
  '--config': 'config',
  '--mode': 'mode',
};

const MULTI_FLAGS = {
  '--files': 'files',
  '--tests': 'tests',
};

function parseVerifyArgs(argv = []) {
  const options = defaultOptions();
  for (let i = 0; i < argv.length; i++) {
    let arg = argv[i];
    let inlineValue = null;
    const eq = arg.indexOf('=');
    if (arg.startsWith('--') && eq > 0) {
      inlineValue = arg.slice(eq + 1);
      arg = arg.slice(0, eq);
    }
    if (BOOLEAN_FLAGS[arg]) {
      options[BOOLEAN_FLAGS[arg]] = true;
      continue;
    }
    if (VALUE_FLAGS[arg] || MULTI_FLAGS[arg]) {
      const value = inlineValue !== null ? inlineValue : argv[++i];
      if (value === undefined) throw new UsageError(`option ${arg} needs a value`);
      if (MULTI_FLAGS[arg]) {
        const key = MULTI_FLAGS[arg];
        options[key] = options[key].concat(value.split(',').map((s) => s.trim()).filter(Boolean));
      } else {
        options[VALUE_FLAGS[arg]] = value;
      }
      continue;
    }
    if (arg.startsWith('--')) throw new UsageError(`unknown option ${arg}`);
    // Positional arguments are ignored; the subcommand comes from bin/adlc.
  }
  if (!['shadow', 'enforce'].includes(options.mode)) {
    throw new UsageError('--mode must be shadow or enforce');
  }
  if (options.comment && !options.issue) {
    throw new UsageError('--comment needs --issue');
  }
  return options;
}

function loadConfig(cwd, configPath) {
  const defaults = {
    enabled: true,
    testMap: [],
    defaultCommand: null,
    timeoutMs: 900000,
    maxPipelineWaitMs: 0,
  };
  const file = path.resolve(cwd, configPath || '.adlc/verify.json');
  if (!fs.existsSync(file)) return defaults;
  let parsed;
  try {
    parsed = JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch (err) {
    throw new UsageError(`invalid config ${file}: ${err.message}`);
  }
  return Object.assign(defaults, parsed);
}

// ---------------------------------------------------------------------------
// Command runner
// ---------------------------------------------------------------------------

function defaultRunCommand(command, options = {}) {
  const res = spawnSync(command, {
    shell: true,
    cwd: options.cwd,
    encoding: 'utf8',
    timeout: options.timeoutMs || 0,
    env: options.env || process.env,
    // Node's 1 MB default kills a chatty test runner (vitest prints far more)
    // with ENOBUFS, which used to surface as a false "tests: fail".
    maxBuffer: 64 * 1024 * 1024,
  });
  const timedOut = !!(res.error && (res.error.code === 'ETIMEDOUT' || res.signal === 'SIGTERM'));
  return {
    status: res.status === null ? 1 : res.status,
    stdout: res.stdout || '',
    stderr: res.stderr || '',
    signal: res.signal || null,
    error: timedOut ? 'TIMEOUT' : res.error ? res.error.code || res.error.message : null,
  };
}

// ---------------------------------------------------------------------------
// Small helpers
// ---------------------------------------------------------------------------

function check(name, status, reason, next, evidence) {
  const result = { name, status, reason };
  if (next) result.next = next;
  if (evidence && evidence.length) result.evidence = evidence;
  return result;
}

function globToRegExp(glob) {
  let source = '';
  for (let i = 0; i < glob.length; i++) {
    const char = glob[i];
    if (char === '*') {
      if (glob[i + 1] === '*') {
        source += '.*';
        i++;
        if (glob[i + 1] === '/') i++;
      } else {
        source += '[^/]*';
      }
    } else if (char === '?') {
      source += '[^/]';
    } else {
      source += char.replace(/[.+^${}()|[\]\\]/g, '\\$&');
    }
  }
  return new RegExp(`^${source}$`);
}

function parseNameStatus(output) {
  const files = [];
  for (const line of String(output || '').split('\n')) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    const parts = trimmed.split('\t');
    if (parts.length >= 2) files.push(parts[parts.length - 1]);
  }
  return files;
}

function parsePorcelain(output) {
  const files = [];
  for (const line of String(output || '').split('\n')) {
    if (line.length < 4) continue;
    let file = line.slice(3).trim();
    const arrow = file.indexOf(' -> ');
    if (arrow >= 0) file = file.slice(arrow + 4);
    file = file.replace(/^"|"$/g, '');
    if (file) files.push(file);
  }
  return files;
}

function detectBaseRef(cwd, runCommand) {
  for (const ref of ['origin/main', 'gitlab/main', 'main', 'master']) {
    const res = runCommand(`git rev-parse --verify ${ref}`, { cwd });
    if (res.status === 0) return ref;
  }
  return null;
}

function gitValue(cwd, command, runCommand) {
  try {
    const res = runCommand(command, { cwd });
    return res.status === 0 ? String(res.stdout).trim() || null : null;
  } catch (err) {
    return null;
  }
}

// ---------------------------------------------------------------------------
// Diff check
// ---------------------------------------------------------------------------

function getChangedFiles({ cwd, base, uncommitted, runCommand }) {
  const isRepo = runCommand('git rev-parse --is-inside-work-tree', { cwd });
  if (isRepo.status !== 0 || String(isRepo.stdout).trim() !== 'true') {
    return { status: 'inconclusive', reason: 'not a git repository', changed: [] };
  }
  const baseRef = base || detectBaseRef(cwd, runCommand);
  if (!baseRef) {
    return { status: 'inconclusive', reason: 'base ref unknown (no origin/main, gitlab/main, main or master)', changed: [] };
  }
  const baseShaRes = runCommand(`git rev-parse --verify ${baseRef}`, { cwd });
  if (baseShaRes.status !== 0) {
    return { status: 'inconclusive', reason: `base ref ${baseRef} not found`, changed: [] };
  }
  const mergeBaseRes = runCommand(`git merge-base ${baseRef} HEAD`, { cwd });
  if (mergeBaseRes.status !== 0) {
    return { status: 'inconclusive', reason: `no merge-base with ${baseRef}`, changed: [] };
  }
  const mergeBase = String(mergeBaseRes.stdout).trim();
  const diffRes = runCommand(`git diff --name-status ${mergeBase} HEAD`, { cwd });
  if (diffRes.status !== 0) {
    return { status: 'inconclusive', reason: 'git diff failed', changed: [] };
  }
  const changed = parseNameStatus(diffRes.stdout);
  if (uncommitted) {
    const statusRes = runCommand('git status --porcelain', { cwd });
    if (statusRes.status === 0) {
      for (const file of parsePorcelain(statusRes.stdout)) {
        if (!changed.includes(file)) changed.push(file);
      }
    }
  }
  return { status: 'ok', baseRef, baseSha: mergeBase, changed };
}

function evaluateDiff({ cwd, base, files, uncommitted, runCommand }) {
  const name = 'diff';
  try {
    const res = getChangedFiles({ cwd, base, uncommitted, runCommand });
    if (res.status !== 'ok') {
      return {
        changed: [],
        baseSha: null,
        check: check(name, 'inconclusive', res.reason, 'pass --base <ref> or fetch the base branch'),
      };
    }
    const claimed = files && files.length ? files : res.changed;
    const untouched = claimed.filter((file) => !res.changed.includes(file));
    const unclaimed = files && files.length ? res.changed.filter((file) => !claimed.includes(file)) : [];
    const problems = [];
    if (untouched.length) problems.push(`claimed file(s) not changed: ${untouched.join(', ')}`);
    if (unclaimed.length) problems.push(`changed but not claimed: ${unclaimed.join(', ')}`);
    if (problems.length) {
      return {
        changed: res.changed,
        baseSha: res.baseSha,
        check: check(name, 'fail', problems.join('; '), 'fix the claim or the change, then re-run', res.changed),
      };
    }
    return {
      changed: res.changed,
      baseSha: res.baseSha,
      check: check(name, 'pass', `${res.changed.length} changed file(s), all accounted for`, null),
    };
  } catch (err) {
    return {
      changed: [],
      baseSha: null,
      check: check(name, 'inconclusive', `checker error: ${err.message}`, 'inspect the repo state and re-run'),
    };
  }
}

// ---------------------------------------------------------------------------
// Tests check
// ---------------------------------------------------------------------------

function selectTestCommands({ config, changed, explicitTests, fullSuite }) {
  if (explicitTests && explicitTests.length) return explicitTests;
  if (fullSuite) return config.defaultCommand ? [config.defaultCommand] : [];
  const matched = [];
  for (const entry of config.testMap || []) {
    const patterns = (entry.paths || []).map(globToRegExp);
    if (changed.some((file) => patterns.some((re) => re.test(file)))) {
      if (entry.command && !matched.includes(entry.command)) matched.push(entry.command);
    }
  }
  if (matched.length) return matched;
  return config.defaultCommand ? [config.defaultCommand] : [];
}

function checkTests({ cwd, commands, runCommand, timeoutMs, skipped }) {
  const name = 'tests';
  try {
    if (skipped) {
      return check(name, 'inconclusive', 'skipped by --skip-tests', 'run without --skip-tests before closing the card');
    }
    const list = (commands || []).filter(Boolean);
    if (!list.length) {
      return check(name, 'inconclusive', 'no test command mapped and no default command', 'add a mapping to .adlc/verify.json or pass --tests');
    }
    const results = [];
    for (const command of list) {
      const res = runCommand(command, { cwd, timeoutMs });
      const stderr = String(res.stderr || '');
      let status;
      if (res.error === 'TIMEOUT' || res.signal === 'SIGTERM') status = 'inconclusive';
      else if (res.status === 127 || /command not found|not found/i.test(stderr)) status = 'inconclusive';
      else if (res.status === 0) status = 'pass';
      else status = 'fail';
      results.push({ command, status, code: res.status });
    }
    const evidence = results.map((r) => `${r.command}: ${r.status} (exit ${r.code})`);
    const failed = results.filter((r) => r.status === 'fail');
    const unsure = results.filter((r) => r.status === 'inconclusive');
    if (failed.length) {
      return check(name, 'fail', `${failed.map((r) => r.command).join(', ')} exited non-zero`, 'fix the failing tests', evidence);
    }
    if (unsure.length) {
      return check(name, 'inconclusive', `${unsure.map((r) => r.command).join(', ')} could not run`, 'install the runner or run the command yourself', evidence);
    }
    return check(name, 'pass', `${results.length} command(s) passed`, null, evidence);
  } catch (err) {
    return check(name, 'inconclusive', `checker error: ${err.message}`, 'run the test command yourself and record the result');
  }
}

// ---------------------------------------------------------------------------
// Pipeline check
// ---------------------------------------------------------------------------

function checkPipeline({ cwd, mr, head, runCommand, skipped }) {
  const name = 'pipeline';
  try {
    if (skipped) {
      return check(name, 'inconclusive', 'skipped by --skip-pipeline', 'run without --skip-pipeline before closing the card');
    }
    let mrIid = mr;
    if (!mrIid) {
      const branchRes = runCommand('git rev-parse --abbrev-ref HEAD', { cwd });
      const branch = branchRes.status === 0 ? String(branchRes.stdout).trim() : '';
      if (!branch || branch === 'HEAD') {
        return check(name, 'inconclusive', 'no MR: detached HEAD and no --mr', 'pass --mr <iid>');
      }
      const listRes = runCommand(`glab mr list --source-branch ${branch} --output json`, { cwd });
      if (listRes.status !== 0) {
        return check(name, 'inconclusive', 'no MR (glab unavailable or no MR for this branch)', 'pass --mr <iid> or open the MR');
      }
      let list = [];
      try {
        list = JSON.parse(listRes.stdout || '[]');
      } catch (err) {
        list = [];
      }
      mrIid = Array.isArray(list) && list[0] ? list[0].iid : null;
      if (!mrIid) {
        return check(name, 'inconclusive', `no MR for branch ${branch}`, 'open the MR or pass --mr');
      }
    }
    const viewRes = runCommand(`glab mr view ${mrIid} --output json`, { cwd });
    if (viewRes.status !== 0) {
      return check(name, 'inconclusive', `glab unavailable or MR !${mrIid} not found`, 'authenticate glab or pass the right --mr');
    }
    let data;
    try {
      data = JSON.parse(viewRes.stdout);
    } catch (err) {
      return check(name, 'inconclusive', 'could not parse glab output', 'check glab version and auth');
    }
    const pipeline = data.head_pipeline || data.headPipeline || null;
    if (!pipeline) {
      return check(name, 'inconclusive', `MR !${mrIid} has no pipeline yet`, 'wait for the pipeline or push a commit');
    }
    const sha = pipeline.sha || (pipeline.commit && pipeline.commit.id) || null;
    if (sha && head && sha !== head) {
      return check(name, 'inconclusive', `pipeline belongs to ${sha.slice(0, 8)}, head is ${head.slice(0, 8)}`, 'push or wait for the head pipeline');
    }
    const status = String(pipeline.status || '').toLowerCase();
    if (status === 'success') return check(name, 'pass', `pipeline ${sha ? sha.slice(0, 8) : ''} success`, null);
    if (['failed', 'canceled', 'cancelled'].includes(status)) {
      return check(name, 'fail', `pipeline ${status}`, 'fix the pipeline before closing the card');
    }
    return check(name, 'inconclusive', `pipeline ${status || 'unknown'}`, 'wait for the pipeline to finish');
  } catch (err) {
    return check(name, 'inconclusive', `checker error: ${err.message}`, 'check glab manually');
  }
}

// ---------------------------------------------------------------------------
// Base check
// ---------------------------------------------------------------------------

function checkBase({ cwd, base, runCommand }) {
  const name = 'base';
  try {
    const baseRef = base || detectBaseRef(cwd, runCommand);
    if (!baseRef) return check(name, 'inconclusive', 'base ref unknown', 'pass --base <ref>');
    const verifyRes = runCommand(`git rev-parse --verify ${baseRef}`, { cwd });
    if (verifyRes.status !== 0) return check(name, 'inconclusive', `base ref ${baseRef} not found`, 'fetch the base branch');
    const ancestor = runCommand(`git merge-base --is-ancestor ${baseRef} HEAD`, { cwd });
    if (ancestor.status === 0) return check(name, 'pass', `HEAD includes ${baseRef}`, null);
    const ours = runCommand(`git diff --name-only ${baseRef}...HEAD`, { cwd });
    const theirs = runCommand(`git diff --name-only HEAD...${baseRef}`, { cwd });
    if (ours.status !== 0 || theirs.status !== 0) {
      return check(name, 'inconclusive', `could not compare with ${baseRef}`, 'fetch the base branch and re-run');
    }
    const ourFiles = String(ours.stdout).split('\n').filter(Boolean);
    const theirFiles = String(theirs.stdout).split('\n').filter(Boolean);
    const overlap = ourFiles.filter((file) => theirFiles.includes(file));
    if (overlap.length) {
      return check(name, 'fail', `diverged from ${baseRef} in the same files: ${overlap.join(', ')}`, 'rebase or merge the base before closing', overlap);
    }
    return check(name, 'pass', `behind ${baseRef} only in unrelated paths`, null);
  } catch (err) {
    return check(name, 'inconclusive', `checker error: ${err.message}`, 'compare with the base branch manually');
  }
}

// ---------------------------------------------------------------------------
// Report
// ---------------------------------------------------------------------------

function aggregateVerdict(checks) {
  const statuses = (checks || []).map((c) => c.status);
  if (statuses.includes('fail')) return 'fail';
  if (statuses.includes('inconclusive')) return 'inconclusive';
  return 'pass';
}

function exitCodeForVerdict(verdict) {
  if (verdict === 'pass') return 0;
  if (verdict === 'fail') return 1;
  return 2;
}

function validateReport(report) {
  if (!report || typeof report !== 'object') return false;
  if (report.schema !== SCHEMA) return false;
  if (!['pass', 'fail', 'inconclusive'].includes(report.verdict)) return false;
  if (!Array.isArray(report.checks) || report.checks.length === 0) return false;
  return report.checks.every(
    (c) => c && typeof c.name === 'string' && ['pass', 'fail', 'inconclusive'].includes(c.status) && typeof c.reason === 'string'
  );
}

function buildReport({ task, mode, checks, skipped, startedAt, durationMs }) {
  return {
    schema: SCHEMA,
    task,
    mode,
    verdict: aggregateVerdict(checks),
    checks,
    skipped: skipped || [],
    startedAt,
    durationMs,
  };
}

const MARKERS = { pass: '✔', fail: '✖', inconclusive: '?' };

function renderHuman(report) {
  const lines = [];
  lines.push(`Done check: ${report.verdict.toUpperCase()} (${report.mode} mode)`);
  for (const c of report.checks) {
    lines.push(`  ${MARKERS[c.status] || '?'} ${c.name}: ${c.status} - ${c.reason}`);
    if (c.next) lines.push(`      next: ${c.next}`);
  }
  if (report.skipped.length) lines.push(`  skipped: ${report.skipped.join(', ')}`);
  return lines.join('\n');
}

function renderComment(report) {
  const lines = [];
  lines.push(COMMENT_MARKER);
  lines.push(`### ADLC done check: **${report.verdict.toUpperCase()}**`);
  lines.push('');
  lines.push(`Mode: \`${report.mode}\` · Head: \`${(report.task.head || 'unknown').slice(0, 8)}\` · Base: \`${(report.task.base || 'unknown').slice(0, 8)}\``);
  lines.push('');
  lines.push('| Check | Status | Reason |');
  lines.push('| --- | --- | --- |');
  for (const c of report.checks) {
    lines.push(`| ${c.name} | ${c.status} | ${String(c.reason).replace(/\|/g, '\\|')} |`);
  }
  if (report.skipped.length) {
    lines.push('');
    lines.push(`Skipped: ${report.skipped.join(', ')}`);
  }
  const failing = report.checks.filter((c) => c.status !== 'pass' && c.next);
  if (failing.length) {
    lines.push('');
    for (const c of failing) lines.push(`- **${c.name}** next: ${c.next}`);
  }
  if (report.verdict !== 'pass') {
    lines.push('');
    lines.push('Override (only a person may close anyway): `Override: <who> / <why> / <what failed>`');
  }
  return lines.join('\n');
}

// ---------------------------------------------------------------------------
// Issue comment (create or update in place by marker)
// ---------------------------------------------------------------------------

function getProjectPath(cwd, runCommand) {
  const res = runCommand('git remote get-url origin', { cwd });
  if (res.status !== 0) return null;
  const url = String(res.stdout).trim();
  const match = url.match(/[:/]([^/:]+\/[^/]+?)(?:\.git)?$/);
  return match ? match[1] : null;
}

function postIssueComment({ cwd, issue, body, runCommand }) {
  const project = getProjectPath(cwd, runCommand);
  if (!project) return { posted: false, reason: 'no origin remote' };
  const encoded = encodeURIComponent(project);
  const notesRes = runCommand(`glab api projects/${encoded}/issues/${issue}/notes?per_page=100`, { cwd });
  if (notesRes.status !== 0) {
    return { posted: false, reason: 'could not list issue notes (glab auth?)' };
  }
  let notes = [];
  try {
    notes = JSON.parse(notesRes.stdout || '[]');
  } catch (err) {
    notes = [];
  }
  const existing = Array.isArray(notes) ? notes.find((n) => String(n.body || '').includes(COMMENT_MARKER)) : null;
  const safeBody = body.replace(/'/g, "'\\''");
  const command = existing
    ? `glab api projects/${encoded}/issues/${issue}/notes/${existing.id} --method PUT -f body='${safeBody}'`
    : `glab api projects/${encoded}/issues/${issue}/notes --method POST -f body='${safeBody}'`;
  const res = runCommand(command, { cwd });
  return res.status === 0
    ? { posted: true, updated: !!existing }
    : { posted: false, reason: `glab api exited ${res.status}` };
}

// ---------------------------------------------------------------------------
// Main entry
// ---------------------------------------------------------------------------

async function runVerify(rawOptions = {}, deps = {}) {
  const options = Object.assign(defaultOptions(), rawOptions);
  const cwd = path.resolve(options.cwd || process.cwd());
  const env = deps.env || process.env;
  const runCommand = deps.runCommand || defaultRunCommand;
  const startedAt = new Date();
  const config = loadConfig(cwd, options.config);

  if (env.ADLC_DONE_CHECK === 'off' || config.enabled === false) {
    return { disabled: true, exitCode: 0, report: null, jsonPath: null };
  }

  const head = gitValue(cwd, 'git rev-parse HEAD', runCommand);
  const branch = gitValue(cwd, 'git rev-parse --abbrev-ref HEAD', runCommand);

  const diff = evaluateDiff({ cwd, base: options.base, files: options.files, uncommitted: options.uncommitted, runCommand });

  const testCommands = selectTestCommands({
    config,
    changed: diff.changed,
    explicitTests: options.tests,
    fullSuite: options.fullSuite,
  });

  const checks = [
    diff.check,
    checkTests({ cwd, commands: testCommands, runCommand, timeoutMs: config.timeoutMs, skipped: options.skipTests }),
    checkPipeline({ cwd, mr: options.mr, head, runCommand, skipped: options.skipPipeline }),
    checkBase({ cwd, base: options.base, runCommand }),
  ];

  const skipped = [];
  if (options.skipTests) skipped.push('tests');
  if (options.skipPipeline) skipped.push('pipeline');

  const mode = options.mode === 'shadow' ? 'shadow' : 'enforce';
  const report = buildReport({
    task: {
      issue: options.issue ? Number(options.issue) : null,
      branch,
      head,
      base: diff.baseSha,
      mr: options.mr ? Number(options.mr) : null,
    },
    mode,
    checks,
    skipped,
    startedAt: startedAt.toISOString(),
    durationMs: Date.now() - startedAt.getTime(),
  });

  let jsonPath = null;
  if (options.json !== false) {
    jsonPath = path.resolve(cwd, options.json || 'adlc/verify-report.json');
    fs.mkdirSync(path.dirname(jsonPath), { recursive: true });
    fs.writeFileSync(jsonPath, JSON.stringify(report, null, 2), 'utf8');
  }

  let comment = null;
  if (options.comment) {
    comment = postIssueComment({ cwd, issue: options.issue, body: renderComment(report), runCommand });
  }

  const exitCode = mode === 'shadow' ? 0 : exitCodeForVerdict(report.verdict);
  return { disabled: false, exitCode, report, jsonPath, comment };
}

module.exports = {
  SCHEMA,
  COMMENT_MARKER,
  UsageError,
  parseVerifyArgs,
  loadConfig,
  defaultRunCommand,
  globToRegExp,
  parseNameStatus,
  parsePorcelain,
  getChangedFiles,
  selectTestCommands,
  checkTests,
  checkPipeline,
  checkBase,
  aggregateVerdict,
  exitCodeForVerdict,
  validateReport,
  buildReport,
  renderHuman,
  renderComment,
  postIssueComment,
  runVerify,
};
