/**
 * TDD Unit Tests for ADLC Git Worktree Isolation Manager
 */

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const os = require('os');
const { execSync } = require('child_process');

// Module under test
const worktree = require('../lib/worktree');

console.log('Running ADLC Worktree Manager Tests...\n');

// Helper to create a temp directory
function createTempDir(prefix = 'adlc-wt-test-') {
  return fs.mkdtempSync(path.join(os.tmpdir(), prefix));
}

// Helper to cleanup temp directory
function cleanupTempDir(dir) {
  try {
    fs.rmSync(dir, { recursive: true, force: true });
  } catch (err) {
    // Ignore cleanup errors
  }
}

// =========================================================================
// Test 1: ensureGitignore adds .worktrees/ safely
// =========================================================================
{
  const tmpDir = createTempDir('adlc-gitignore-');
  try {
    // Case A: No .gitignore exists
    const res1 = worktree.ensureGitignore(tmpDir);
    assert.strictEqual(res1.added, true, 'Should report added: true');
    const content1 = fs.readFileSync(path.join(tmpDir, '.gitignore'), 'utf8');
    assert.ok(content1.includes('.worktrees/'), 'Should write .worktrees/ to .gitignore');

    // Case B: .gitignore already contains .worktrees/
    const res2 = worktree.ensureGitignore(tmpDir);
    assert.strictEqual(res2.added, false, 'Should report added: false when already present');

    // Case C: .gitignore contains .worktrees without trailing slash
    const tmpDir2 = createTempDir('adlc-gitignore-slash-');
    fs.writeFileSync(path.join(tmpDir2, '.gitignore'), 'node_modules/\n.worktrees\n.env\n');
    const res3 = worktree.ensureGitignore(tmpDir2);
    assert.strictEqual(res3.added, false, 'Should recognize .worktrees without trailing slash');
    cleanupTempDir(tmpDir2);

    console.log('  ✔ Test 1 passed: ensureGitignore safely registers .worktrees/');
  } finally {
    cleanupTempDir(tmpDir);
  }
}

// =========================================================================
// Test 2: parseWorktreeList parses git worktree porcelain output
// =========================================================================
{
  const samplePorcelain = `worktree /Users/developer/project
HEAD a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2
branch refs/heads/staging

worktree /Users/developer/project/.worktrees/feat-9-worktree
HEAD b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3
branch refs/heads/feat/9-worktree

worktree /Users/developer/project/.worktrees/detached-head
HEAD c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4
detached
locked Maintenance in progress
`;

  const parsed = worktree.parseWorktreeList(samplePorcelain);
  assert.strictEqual(parsed.length, 3, 'Should parse 3 worktrees');

  // Worktree 0 (Main)
  assert.strictEqual(parsed[0].path, '/Users/developer/project');
  assert.strictEqual(parsed[0].branch, 'refs/heads/staging');
  assert.strictEqual(parsed[0].shortBranch, 'staging');
  assert.strictEqual(parsed[0].isMain, true);
  assert.strictEqual(parsed[0].isBare, false);
  assert.strictEqual(parsed[0].isLocked, false);

  // Worktree 1 (Feature)
  assert.strictEqual(parsed[1].path, '/Users/developer/project/.worktrees/feat-9-worktree');
  assert.strictEqual(parsed[1].branch, 'refs/heads/feat/9-worktree');
  assert.strictEqual(parsed[1].shortBranch, 'feat/9-worktree');
  assert.strictEqual(parsed[1].isMain, false);

  // Worktree 2 (Detached & Locked)
  assert.strictEqual(parsed[2].isDetached, true);
  assert.strictEqual(parsed[2].isLocked, true);
  assert.strictEqual(parsed[2].lockReason, 'Maintenance in progress');

  console.log('  ✔ Test 2 passed: parseWorktreeList correctly parses porcelain output');
}

// =========================================================================
// Test 3: Command builder and options verification
// =========================================================================
{
  const mockCalls = [];
  const mockExec = (cmd, opts) => {
    mockCalls.push({ cmd, opts });
    return '';
  };

  const tmpRepo = createTempDir('adlc-mock-repo-');
  try {
    // 3.1 createWorktree invokes git worktree add
    const wtRes = worktree.createWorktree(tmpRepo, 'feat/10-doc-review', {
      baseBranch: 'origin/staging',
      exec: mockExec,
    });

    assert.strictEqual(wtRes.success, true);
    assert.strictEqual(wtRes.branch, 'feat/10-doc-review');
    assert.ok(wtRes.worktreeDir.endsWith('.worktrees/feat-10-doc-review'));

    // Check executed git command
    const createCmd = mockCalls.find(c => c.cmd.includes('worktree add'));
    assert.ok(createCmd, 'Should call git worktree add');
    assert.ok(createCmd.cmd.includes('git worktree add'), 'Must include git worktree add');
    assert.ok(createCmd.cmd.includes('-b "feat/10-doc-review"'), 'Must specify new branch');
    assert.ok(createCmd.cmd.includes('"origin/staging"'), 'Must specify base branch');

    // 3.2 removeWorktree invokes git worktree remove and prune
    mockCalls.length = 0;
    const rmRes = worktree.removeWorktree(tmpRepo, wtRes.worktreeDir, {
      force: true,
      exec: mockExec,
    });
    assert.strictEqual(rmRes.success, true);
    assert.ok(mockCalls.some(c => c.cmd.includes('git worktree remove --force')));
    assert.ok(mockCalls.some(c => c.cmd.includes('git worktree prune')));

    console.log('  ✔ Test 3 passed: createWorktree and removeWorktree dispatch correct Git commands');
  } finally {
    cleanupTempDir(tmpRepo);
  }
}

// =========================================================================
// Test 4: Safety guard prevents removing main worktree
// =========================================================================
{
  const tmpRepo = createTempDir('adlc-safety-');
  try {
    assert.throws(
      () => {
        worktree.removeWorktree(tmpRepo, tmpRepo);
      },
      /Cannot remove the main repository working tree/i,
      'Should refuse to remove root repository'
    );
    console.log('  ✔ Test 4 passed: Safety guard prevents removing main repository root');
  } finally {
    cleanupTempDir(tmpRepo);
  }
}

// =========================================================================
// Test 5: End-to-End Real Git Worktree Lifecycle in Temporary Repository
// =========================================================================
{
  const tmpGitDir = createTempDir('adlc-real-git-');
  try {
    // Initialize actual git repository
    execSync('git init', { cwd: tmpGitDir, stdio: 'pipe' });
    execSync('git config user.name "ADLC Test"', { cwd: tmpGitDir, stdio: 'pipe' });
    execSync('git config user.email "test@adlc.dev"', { cwd: tmpGitDir, stdio: 'pipe' });

    // Initial commit
    fs.writeFileSync(path.join(tmpGitDir, 'README.md'), '# Initial Repo\n');
    execSync('git add README.md && git commit -m "initial commit"', { cwd: tmpGitDir, stdio: 'pipe' });

    // Rename branch to staging
    execSync('git branch -M staging', { cwd: tmpGitDir, stdio: 'pipe' });

    // 1. Create worktree
    const createResult = worktree.createWorktree(tmpGitDir, 'feat/task-isolation', {
      baseBranch: 'staging',
    });
    assert.strictEqual(createResult.success, true);
    assert.ok(fs.existsSync(createResult.worktreeDir), 'Worktree directory should physically exist');

    // Verify .gitignore automatically updated
    const gitignoreContent = fs.readFileSync(path.join(tmpGitDir, '.gitignore'), 'utf8');
    assert.ok(gitignoreContent.includes('.worktrees/'), '.gitignore must contain .worktrees/');

    // 2. List worktrees
    const list = worktree.listWorktrees(tmpGitDir);
    assert.strictEqual(list.length, 2, 'Should list main + 1 feature worktree');
    const featWt = list.find(w => w.shortBranch === 'feat/task-isolation');
    assert.ok(featWt, 'Feature worktree should be found in list');
    assert.strictEqual(featWt.isMain, false);

    // 3. Remove worktree
    const removeResult = worktree.removeWorktree(tmpGitDir, createResult.worktreeDir);
    assert.strictEqual(removeResult.success, true);
    assert.ok(!fs.existsSync(createResult.worktreeDir), 'Worktree directory should be deleted');

    // 4. Verify list after removal
    const listAfter = worktree.listWorktrees(tmpGitDir);
    assert.strictEqual(listAfter.length, 1, 'Only main worktree should remain');

    console.log('  ✔ Test 5 passed: End-to-end real Git worktree lifecycle works as expected');
  } finally {
    cleanupTempDir(tmpGitDir);
  }
}

// =========================================================================
// Test 6: verifyWorktreePlan audits spec, plan, review and approval status
// =========================================================================
{
  const tmpWt = createTempDir('adlc-wt-plan-');
  try {
    const adlcDir = path.join(tmpWt, 'adlc');
    fs.mkdirSync(adlcDir, { recursive: true });

    // State 1: Incomplete (no spec or plan)
    const status1 = worktree.verifyWorktreePlan(tmpWt);
    assert.strictEqual(status1.hasSpec, false);
    assert.strictEqual(status1.hasPlan, false);
    assert.strictEqual(status1.hasReview, false);
    assert.strictEqual(status1.isArchitectApproved, false);

    // State 2: Spec and Plan created, but unreviewed
    fs.writeFileSync(path.join(adlcDir, 'spec.md'), '# Technical Spec\n');
    fs.writeFileSync(path.join(adlcDir, 'plan.md'), '# Plan\n- [ ] Checkpoint 1 (Unapproved)\n');

    const status2 = worktree.verifyWorktreePlan(tmpWt);
    assert.strictEqual(status2.hasSpec, true);
    assert.strictEqual(status2.hasPlan, true);
    assert.strictEqual(status2.hasReview, false);
    assert.strictEqual(status2.isArchitectApproved, false);

    // State 3: Reviewed and Checkpoint signed by AI Architect
    fs.writeFileSync(path.join(adlcDir, 'review.md'), '# Architectural Review\nStatus: APPROVED\n');
    fs.writeFileSync(
      path.join(adlcDir, 'plan.md'),
      '# Plan\n- [x] **Reviewed by AI Architect**\n- [ ] Checkpoint 1\n'
    );

    const status3 = worktree.verifyWorktreePlan(tmpWt);
    assert.strictEqual(status3.hasReview, true);
    assert.strictEqual(status3.isArchitectApproved, true);

    console.log('  ✔ Test 6 passed: verifyWorktreePlan audits planning and review states');
  } finally {
    cleanupTempDir(tmpWt);
  }
}

console.log('\nAll Worktree Tests Passed!\n');
