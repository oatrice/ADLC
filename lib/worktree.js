/**
 * ADLC Git Worktree Isolation Manager
 * Safe workspace orchestration for concurrent task pipelines and sub-agents
 */

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

/**
 * Ensure that .worktrees/ is registered in .gitignore
 * @param {string} repoDir - Root directory of the repository
 * @param {string} entry - Directory entry to ignore (default: .worktrees/)
 * @returns {{ added: boolean, path: string }}
 */
function ensureGitignore(repoDir, entry = '.worktrees/') {
  const gitignorePath = path.join(repoDir, '.gitignore');
  const normalizedEntry = entry.replace(/\/+$/, '');

  if (!fs.existsSync(gitignorePath)) {
    fs.writeFileSync(gitignorePath, `# ADLC Worktree Isolation\n${entry}\n`, 'utf8');
    return { added: true, path: gitignorePath };
  }

  const content = fs.readFileSync(gitignorePath, 'utf8');
  const lines = content.split('\n');
  const alreadyIgnored = lines.some(line => {
    const trimmed = line.trim();
    return (
      trimmed === entry ||
      trimmed === normalizedEntry ||
      trimmed === `${normalizedEntry}/`
    );
  });

  if (alreadyIgnored) {
    return { added: false, path: gitignorePath };
  }

  const trailingNewline = content.endsWith('\n') ? '' : '\n';
  const appendContent = `${trailingNewline}\n# ADLC Worktree Isolation\n${entry}\n`;
  fs.appendFileSync(gitignorePath, appendContent, 'utf8');
  return { added: true, path: gitignorePath };
}

/**
 * Parse git worktree list --porcelain output
 * @param {string} porcelainOutput - Raw stdout from git worktree list --porcelain
 * @returns {Array<Object>}
 */
function parseWorktreeList(porcelainOutput) {
  if (!porcelainOutput || typeof porcelainOutput !== 'string') {
    return [];
  }

  const worktrees = [];
  const blocks = porcelainOutput.trim().split(/\r?\n\r?\n/);

  for (let i = 0; i < blocks.length; i++) {
    const block = blocks[i].trim();
    if (!block) continue;

    const lines = block.split(/\r?\n/);
    const item = {
      path: null,
      head: null,
      branch: null,
      shortBranch: null,
      isMain: i === 0,
      isBare: false,
      isDetached: false,
      isLocked: false,
      lockReason: null,
      isPrunable: false,
      pruneReason: null,
    };

    for (const line of lines) {
      if (line.startsWith('worktree ')) {
        item.path = line.slice('worktree '.length).trim();
      } else if (line.startsWith('HEAD ')) {
        item.head = line.slice('HEAD '.length).trim();
      } else if (line.startsWith('branch ')) {
        const fullBranch = line.slice('branch '.length).trim();
        item.branch = fullBranch;
        item.shortBranch = fullBranch.replace(/^refs\/heads\//, '');
      } else if (line === 'bare') {
        item.isBare = true;
      } else if (line === 'detached') {
        item.isDetached = true;
      } else if (line.startsWith('locked')) {
        item.isLocked = true;
        const reason = line.slice('locked'.length).trim();
        item.lockReason = reason.length > 0 ? reason : null;
      } else if (line.startsWith('prunable')) {
        item.isPrunable = true;
        const reason = line.slice('prunable'.length).trim();
        item.pruneReason = reason.length > 0 ? reason : null;
      }
    }

    if (item.path) {
      worktrees.push(item);
    }
  }

  return worktrees;
}

/**
 * List all active git worktrees for a repository
 * @param {string} repoDir - Root directory of the repository
 * @param {Object} options - Optional exec override
 * @returns {Array<Object>}
 */
function listWorktrees(repoDir, options = {}) {
  const exec = options.exec || ((cmd, opts) => execSync(cmd, { cwd: repoDir, encoding: 'utf8', stdio: 'pipe', ...opts }));
  try {
    const output = exec('git worktree list --porcelain', { cwd: repoDir });
    return parseWorktreeList(output);
  } catch (err) {
    throw new Error(`Failed to list git worktrees: ${err.message}`);
  }
}

/**
 * Create an isolated git worktree
 * @param {string} repoDir - Root directory of the repository
 * @param {string} branchName - Name of the new or existing branch
 * @param {Object} options - Options: baseBranch, worktreeDir, force, ensureIgnore, exec
 * @returns {Object}
 */
function createWorktree(repoDir, branchName, options = {}) {
  const exec = options.exec || ((cmd, opts) => execSync(cmd, { cwd: repoDir, encoding: 'utf8', stdio: 'pipe', ...opts }));
  const baseBranch = options.baseBranch || 'staging';
  const slug = branchName.replace(/\//g, '-');
  const worktreeDir = options.worktreeDir || path.join(repoDir, '.worktrees', slug);

  if (options.ensureIgnore !== false) {
    ensureGitignore(repoDir);
  }

  // Ensure parent directory exists
  const parentDir = path.dirname(worktreeDir);
  if (!fs.existsSync(parentDir)) {
    fs.mkdirSync(parentDir, { recursive: true });
  }

  const forceFlag = options.force ? '--force ' : '';
  const cmd = `git worktree add ${forceFlag}"${worktreeDir}" -b "${branchName}" "${baseBranch}"`;

  try {
    exec(cmd, { cwd: repoDir });
  } catch (err) {
    // If branch already exists locally, try checking it out directly
    if (err.message && err.message.includes('already exists')) {
      const fallbackCmd = `git worktree add ${forceFlag}"${worktreeDir}" "${branchName}"`;
      exec(fallbackCmd, { cwd: repoDir });
    } else {
      throw new Error(`Failed to create worktree: ${err.message}`);
    }
  }

  return {
    success: true,
    worktreeDir,
    branch: branchName,
    baseBranch,
  };
}

/**
 * Remove an isolated worktree and prune references
 * @param {string} repoDir - Root directory of the repository
 * @param {string} target - Worktree directory path or branch name
 * @param {Object} options - Options: force, prune, exec
 * @returns {Object}
 */
function removeWorktree(repoDir, target, options = {}) {
  const exec = options.exec || ((cmd, opts) => execSync(cmd, { cwd: repoDir, encoding: 'utf8', stdio: 'pipe', ...opts }));

  let worktreePath = target;
  if (!path.isAbsolute(worktreePath)) {
    const candidate = path.join(repoDir, '.worktrees', target.replace(/\//g, '-'));
    if (fs.existsSync(candidate)) {
      worktreePath = candidate;
    } else {
      worktreePath = path.resolve(repoDir, target);
    }
  }

  // Safety check: Never remove the main repository working tree
  const resolvedTarget = path.resolve(worktreePath);
  const resolvedRepo = path.resolve(repoDir);
  if (resolvedTarget === resolvedRepo) {
    throw new Error(`Cannot remove the main repository working tree: ${resolvedTarget}`);
  }

  const forceFlag = options.force ? '--force ' : '';
  const cmd = `git worktree remove ${forceFlag}"${resolvedTarget}"`;

  try {
    exec(cmd, { cwd: repoDir });
  } catch (err) {
    throw new Error(`Failed to remove worktree at "${resolvedTarget}": ${err.message}`);
  }

  if (options.prune !== false) {
    try {
      exec('git worktree prune', { cwd: repoDir });
    } catch (pruneErr) {
      // Ignore prune errors if harmless
    }
  }

  return {
    success: true,
    removedPath: resolvedTarget,
  };
}

/**
 * Clean secondary worktrees
 * @param {string} repoDir - Root directory of the repository
 * @param {Object} options - Options: all, force, exec
 * @returns {Object}
 */
function cleanWorktrees(repoDir, options = {}) {
  const list = listWorktrees(repoDir, options);
  const removed = [];

  for (const wt of list) {
    if (wt.isMain) continue;
    // Only remove worktrees under .worktrees or secondary paths
    try {
      removeWorktree(repoDir, wt.path, options);
      removed.push(wt.path);
    } catch (err) {
      console.warn(`Warning: Could not remove worktree ${wt.path}: ${err.message}`);
    }
  }

  return {
    success: true,
    removed,
  };
}

/**
 * Audit planning and review documents in a worktree
 * @param {string} worktreePath - Path to the worktree
 * @returns {Object}
 */
function verifyWorktreePlan(worktreePath) {
  const adlcDir = path.join(worktreePath, 'adlc');
  const specPath = path.join(adlcDir, 'spec.md');
  const planPath = path.join(adlcDir, 'plan.md');
  const reviewPath = path.join(adlcDir, 'review.md');

  const hasSpec = fs.existsSync(specPath);
  const hasPlan = fs.existsSync(planPath);
  const hasReview = fs.existsSync(reviewPath);

  let isArchitectApproved = false;
  if (hasPlan) {
    const planContent = fs.readFileSync(planPath, 'utf8');
    // Check for "- [x] **Reviewed by AI Architect**" or "- [x] Reviewed by AI Architect"
    const approvalRegex = /-\s*\[x\]\s*(?:\*\*)?Reviewed by AI Architect(?:\*\*)?/i;
    isArchitectApproved = approvalRegex.test(planContent);
  }

  return {
    hasSpec,
    hasPlan,
    hasReview,
    isArchitectApproved,
  };
}

module.exports = {
  ensureGitignore,
  parseWorktreeList,
  listWorktrees,
  createWorktree,
  removeWorktree,
  cleanWorktrees,
  verifyWorktreePlan,
};
