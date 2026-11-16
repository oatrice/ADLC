/**
 * ADLC Adaptive Human-In-The-Loop (HITL) Verification & Presence Module
 * 
 * Provides:
 * 1. Zero-dependency macOS user presence detection via IOHIDSystem idle time.
 * 2. Markdown test verification evidence extraction (steps, screenshots, checklist progress).
 * 3. Local presentation mode (macOS Quick Look `qlmanage -p`).
 * 4. Remote presentation mode (Telegram `/sendPhoto` multipart upload & Discord webhook embeds).
 * 5. Adaptive dispatch routing based on active presence (< 60s idle).
 */

const fs = require('fs');
const path = require('path');
const https = require('https');
const { execSync, spawn } = require('child_process');

/**
 * Parses idle time in nanoseconds from IOHIDSystem output and returns seconds.
 */
function parseIdleTime(ioregOutput) {
  if (!ioregOutput || typeof ioregOutput !== 'string') return null;
  const match = ioregOutput.match(/"HIDIdleTime"\s*=\s*(\d+)/);
  if (!match) return null;
  const nano = parseInt(match[1], 10);
  if (isNaN(nano)) return null;
  return Math.floor(nano / 1000000000);
}

/**
 * Gets user idle time in seconds on macOS.
 * Falls back to ADLC_USER_IDLE_SECONDS env variable if provided.
 */
function getUserIdleTime() {
  if (process.env.ADLC_USER_IDLE_SECONDS !== undefined) {
    const val = parseInt(process.env.ADLC_USER_IDLE_SECONDS, 10);
    return isNaN(val) ? null : val;
  }

  if (process.platform !== 'darwin') {
    return null;
  }

  try {
    const out = execSync('ioreg -c IOHIDSystem', {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
      timeout: 3000,
    });
    return parseIdleTime(out);
  } catch (err) {
    return null;
  }
}

/**
 * Determines whether user is present at desk.
 * Default threshold: 60 seconds idle.
 */
function isUserPresent(thresholdSeconds = 60, options = {}) {
  let idle = options.idleSeconds;
  if (idle === undefined) {
    idle = getUserIdleTime();
  }

  if (idle === null || idle === undefined) {
    // If presence cannot be determined, default to user away unless specified
    return options.fallbackPresent || false;
  }

  return idle < thresholdSeconds;
}

/**
 * Extracts test verification evidence from markdown content or file path.
 */
function extractEvidence(contentOrPath) {
  let content = contentOrPath;
  let sourcePath = null;

  if (typeof contentOrPath === 'string' && (fs.existsSync(contentOrPath) || contentOrPath.endsWith('.md'))) {
    if (fs.existsSync(contentOrPath)) {
      sourcePath = contentOrPath;
      content = fs.readFileSync(contentOrPath, 'utf8');
    }
  }

  if (typeof content !== 'string') {
    content = '';
  }

  // Extract title
  const titleMatch = content.match(/^#\s+(.+)$/m);
  const title = titleMatch ? titleMatch[1].trim() : 'Manual Verification Evidence';

  // Extract checklist steps
  const steps = [];
  const lines = content.split('\n');
  for (const line of lines) {
    const trimmed = line.trim();
    const taskMatch = trimmed.match(/^[-*]\s*\[([ xX])\]\s*(.+)$/);
    if (taskMatch) {
      const checked = taskMatch[1].toLowerCase() === 'x';
      steps.push({
        text: taskMatch[2].trim(),
        checked,
      });
    }
  }

  const completedCount = steps.filter((s) => s.checked).length;
  const totalCount = steps.length;
  const percent = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

  // Extract screenshot image paths
  // Matches markdown images: ![alt](path/to/image.png)
  const screenshots = [];
  const imgRegex = /!\[.*?\]\((.*?\.(?:png|jpg|jpeg|webp|gif))\)/gi;
  let match;
  while ((match = imgRegex.exec(content)) !== null) {
    let imgPath = match[1].trim();
    if (sourcePath && !path.isAbsolute(imgPath)) {
      const resolved = path.resolve(path.dirname(sourcePath), imgPath);
      if (fs.existsSync(resolved)) {
        screenshots.push(resolved);
        continue;
      }
    }
    screenshots.push(imgPath);
  }

  // Also check for explicit screenshot links or files mentioned in .agents/screenshots/
  const fileRegex = /(?:^|\s)([\w./-]+\.(?:png|jpg|jpeg|webp|gif))(?:\s|$)/gi;
  while ((match = fileRegex.exec(content)) !== null) {
    const p = match[1].trim();
    if (p.includes('.agents/screenshots/') && !screenshots.includes(p)) {
      screenshots.push(p);
    }
  }

  return {
    title,
    steps,
    totalCount,
    completedCount,
    percent,
    screenshots,
  };
}

/**
 * Formats a clean markdown caption suitable for Telegram or Discord.
 */
function formatEvidenceCaption(evidence) {
  const lines = [];
  lines.push(`🔍 *${evidence.title || 'HITL Verification Evidence'}*`);
  if (evidence.stage) {
    lines.push(`*Stage:* ${evidence.stage}`);
  }
  lines.push(`*Checklist Progress:* ${evidence.completedCount}/${evidence.totalCount} (${evidence.percent}%)`);

  if (evidence.steps && evidence.steps.length > 0) {
    lines.push('\n*Verification Checklist:*');
    for (const step of evidence.steps.slice(0, 8)) {
      const icon = step.checked ? '✅' : '⬜';
      lines.push(`${icon} ${step.text}`);
    }
    if (evidence.steps.length > 8) {
      lines.push(`_...and ${evidence.steps.length - 8} more steps_`);
    }
  }

  if (evidence.screenshots && evidence.screenshots.length > 0) {
    lines.push(`\n🖼 *Visual Proof:* ${evidence.screenshots.length} screenshot(s) attached.`);
  }

  return lines.join('\n');
}

/**
 * Builds Telegram photo payload with inline action buttons (Approve / Reject).
 */
function buildTelegramPhotoPayload(evidence, chatId, options = {}) {
  const stage = options.stage || 'verification';
  const actionId = options.actionId || 'hitl';
  const caption = formatEvidenceCaption(evidence);

  const inlineKeyboard = [
    [
      { text: '✅ Approve', callback_data: `adlc:approve:${stage}:${actionId}` },
      { text: '❌ Reject', callback_data: `adlc:reject:${stage}:${actionId}` },
    ],
  ];

  return {
    chat_id: String(chatId),
    caption,
    parse_mode: 'Markdown',
    reply_markup: JSON.stringify({ inline_keyboard: inlineKeyboard }),
  };
}

/**
 * Builds Discord embed payload referencing an attached image file.
 */
function buildDiscordPhotoPayload(evidence, filename = 'screenshot.png') {
  const isComplete = evidence.totalCount > 0 && evidence.completedCount === evidence.totalCount;
  const color = isComplete ? 0x00cc66 : 0xffaa00;

  const fields = [];
  if (evidence.steps && evidence.steps.length > 0) {
    const stepLines = evidence.steps.slice(0, 5).map((s) => `${s.checked ? '✅' : '⬜'} ${s.text}`).join('\n');
    fields.push({
      name: `Verification Steps (${evidence.completedCount}/${evidence.totalCount})`,
      value: stepLines || 'None',
      inline: false,
    });
  }

  return {
    embeds: [
      {
        title: evidence.title || 'ADLC HITL Verification Evidence',
        description: `Checklist progress: **${evidence.percent}%** completed.`,
        color,
        fields,
        image: {
          url: `attachment://${path.basename(filename)}`,
        },
        footer: { text: 'ADLC Adaptive HITL Gatekeeper' },
        timestamp: new Date().toISOString(),
      },
    ],
  };
}

/**
 * Builds multipart/form-data Buffer without external dependencies.
 */
function buildMultipartBody(fields, fileField, boundary) {
  const chunks = [];

  // 1. Text Fields
  if (fields) {
    for (const [key, value] of Object.entries(fields)) {
      if (value === undefined || value === null) continue;
      chunks.push(
        Buffer.from(
          `--${boundary}\r\nContent-Disposition: form-data; name="${key}"\r\n\r\n${value}\r\n`,
          'utf8'
        )
      );
    }
  }

  // 2. File Field
  if (fileField && fileField.buffer) {
    const fn = fileField.filename || 'attachment.png';
    const ct = fileField.contentType || 'image/png';
    const fieldName = fileField.fieldname || 'file';

    chunks.push(
      Buffer.from(
        `--${boundary}\r\nContent-Disposition: form-data; name="${fieldName}"; filename="${fn}"\r\nContent-Type: ${ct}\r\n\r\n`,
        'utf8'
      )
    );
    chunks.push(fileField.buffer);
    chunks.push(Buffer.from('\r\n', 'utf8'));
  }

  // 3. Final Boundary
  chunks.push(Buffer.from(`--${boundary}--\r\n`, 'utf8'));

  return Buffer.concat(chunks);
}

/**
 * Determines presentation mode based on presence:
 * 'local' (desk active), 'remote' (user away), or 'both'.
 */
function determinePresentationMode(options = {}) {
  if (options.mode) return options.mode;
  const present = isUserPresent(options.threshold || 60, options);
  return present ? 'local' : 'remote';
}

/**
 * Escapes characters for HTML output.
 */
function escapeHtml(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Generates a self-contained HTML verification & test result report.
 * Includes status badge, checklist steps, and screenshot gallery.
 */
function generateHtmlReport(evidence, outputPath = null, options = {}) {
  const isComplete = evidence.totalCount > 0 && evidence.completedCount === evidence.totalCount;
  const statusColor = isComplete ? '#10b981' : '#f59e0b';
  const statusText = isComplete ? 'PASSED &amp; READY FOR SIGN-OFF' : 'VERIFICATION PENDING';

  const stepsHtml = (evidence.steps || [])
    .map((step) => {
      const icon = step.checked ? '&#10004;' : '&#9634;';
      const badgeClass = step.checked ? 'step-checked' : 'step-pending';
      return `
        <li class="step-item ${badgeClass}">
          <span class="step-icon">${icon}</span>
          <span class="step-text">${escapeHtml(step.text)}</span>
        </li>
      `;
    })
    .join('');

  const screenshotsHtml = (evidence.screenshots || [])
    .map((s) => {
      let imgSrc = s;
      if (options.embedBase64 && fs.existsSync(s)) {
        const ext = path.extname(s).toLowerCase();
        const mime = ext === '.jpg' || ext === '.jpeg' ? 'image/jpeg' : 'image/png';
        imgSrc = `data:${mime};base64,${fs.readFileSync(s).toString('base64')}`;
      }
      return `
        <div class="screenshot-card">
          <div class="screenshot-header">${escapeHtml(path.basename(s))}</div>
          <a href="${imgSrc}" target="_blank">
            <img src="${imgSrc}" alt="${escapeHtml(path.basename(s))}" loading="lazy" />
          </a>
        </div>
      `;
    })
    .join('');

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${escapeHtml(evidence.title || 'ADLC Verification Report')}</title>
  <style>
    :root {
      --bg: #0f172a;
      --card-bg: #1e293b;
      --border: #334155;
      --text: #f8fafc;
      --text-dim: #94a3b8;
      --accent: #38bdf8;
      --success: #10b981;
      --warning: #f59e0b;
    }
    @media (prefers-color-scheme: light) {
      :root {
        --bg: #f8fafc;
        --card-bg: #ffffff;
        --border: #e2e8f0;
        --text: #0f172a;
        --text-dim: #64748b;
        --accent: #0284c7;
      }
    }
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      background: var(--bg);
      color: var(--text);
      margin: 0;
      padding: 2rem;
      line-height: 1.5;
    }
    .container {
      max-width: 900px;
      margin: 0 auto;
    }
    .header {
      background: var(--card-bg);
      border: 1px solid var(--border);
      border-radius: 12px;
      padding: 1.5rem;
      margin-bottom: 1.5rem;
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      flex-wrap: wrap;
      gap: 1rem;
    }
    .title-area h1 {
      margin: 0 0 0.5rem 0;
      font-size: 1.5rem;
    }
    .meta {
      color: var(--text-dim);
      font-size: 0.875rem;
    }
    .badge {
      display: inline-block;
      padding: 0.35rem 0.75rem;
      border-radius: 9999px;
      font-weight: 600;
      font-size: 0.75rem;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      background: ${statusColor}22;
      color: ${statusColor};
      border: 1px solid ${statusColor};
    }
    .card {
      background: var(--card-bg);
      border: 1px solid var(--border);
      border-radius: 12px;
      padding: 1.5rem;
      margin-bottom: 1.5rem;
    }
    .card h2 {
      margin-top: 0;
      font-size: 1.25rem;
      border-bottom: 1px solid var(--border);
      padding-bottom: 0.75rem;
      display: flex;
      justify-content: space-between;
      align-items: center;
    }
    .progress-bar-wrap {
      background: var(--border);
      height: 8px;
      border-radius: 4px;
      overflow: hidden;
      margin-bottom: 1rem;
    }
    .progress-bar-fill {
      background: ${statusColor};
      height: 100%;
      width: ${evidence.percent}%;
      transition: width 0.3s ease;
    }
    .step-list {
      list-style: none;
      padding: 0;
      margin: 0;
    }
    .step-item {
      padding: 0.75rem 0.5rem;
      border-bottom: 1px solid var(--border);
      display: flex;
      align-items: center;
      gap: 0.75rem;
    }
    .step-item:last-child {
      border-bottom: none;
    }
    .step-checked .step-icon {
      color: var(--success);
      font-weight: bold;
    }
    .step-pending .step-icon {
      color: var(--warning);
    }
    .gallery-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
      gap: 1rem;
    }
    .screenshot-card {
      border: 1px solid var(--border);
      border-radius: 8px;
      overflow: hidden;
      background: var(--bg);
    }
    .screenshot-header {
      padding: 0.5rem 0.75rem;
      font-size: 0.75rem;
      color: var(--text-dim);
      font-family: monospace;
      border-bottom: 1px solid var(--border);
    }
    .screenshot-card img {
      width: 100%;
      height: auto;
      display: block;
      transition: transform 0.2s ease;
    }
    .screenshot-card img:hover {
      opacity: 0.95;
    }
    .footer {
      text-align: center;
      font-size: 0.75rem;
      color: var(--text-dim);
      margin-top: 2rem;
    }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <div class="title-area">
        <h1>${escapeHtml(evidence.title || 'ADLC Verification Report')}</h1>
        <div class="meta">
          <span>Stage: <strong>${escapeHtml(evidence.stage || 'HITL Verification')}</strong></span> |
          <span>Generated: ${new Date().toLocaleString()}</span>
        </div>
      </div>
      <div>
        <span class="badge">${statusText}</span>
      </div>
    </div>

    <div class="card">
      <h2>
        <span>Test Checklist &amp; Verification Steps</span>
        <span style="font-size: 0.875rem; color: var(--text-dim);">${evidence.completedCount}/${evidence.totalCount} (${evidence.percent}%)</span>
      </h2>
      <div class="progress-bar-wrap">
        <div class="progress-bar-fill"></div>
      </div>
      <ul class="step-list">
        ${stepsHtml || '<li class="step-item">No checklist steps detected.</li>'}
      </ul>
    </div>

    ${
      (evidence.screenshots && evidence.screenshots.length > 0)
        ? `
    <div class="card">
      <h2>Visual Test Evidence (${evidence.screenshots.length} Screenshots)</h2>
      <div class="gallery-grid">
        ${screenshotsHtml}
      </div>
    </div>
    `
        : ''
    }

    <div class="footer">
      Generated automatically by ADLC Adaptive Verification Engine &bull; Markdown-Driven Architecture
    </div>
  </div>
</body>
</html>`;

  if (outputPath) {
    const dir = path.dirname(outputPath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(outputPath, html, 'utf8');
  }

  return { html, filePath: outputPath };
}

/**
 * Presents screenshots and/or HTML verification report locally on macOS via Quick Look (`qlmanage -p`).
 * Runs non-blocking / detached.
 */
function presentLocalEvidence(evidenceOrScreenshots, options = {}) {
  if (process.platform !== 'darwin') return false;

  let filesToPreview = [];

  if (Array.isArray(evidenceOrScreenshots)) {
    filesToPreview = evidenceOrScreenshots;
  } else if (typeof evidenceOrScreenshots === 'string') {
    filesToPreview = [evidenceOrScreenshots];
  } else if (evidenceOrScreenshots && typeof evidenceOrScreenshots === 'object') {
    if (evidenceOrScreenshots.htmlReportPath && fs.existsSync(evidenceOrScreenshots.htmlReportPath)) {
      filesToPreview.push(evidenceOrScreenshots.htmlReportPath);
    }
    if (Array.isArray(evidenceOrScreenshots.screenshots)) {
      filesToPreview.push(...evidenceOrScreenshots.screenshots);
    }
  }

  const validFiles = filesToPreview.filter(
    (f) => typeof f === 'string' && fs.existsSync(f)
  );

  if (validFiles.length === 0) return false;

  try {
    const child = spawn('qlmanage', ['-p', ...validFiles], {
      detached: true,
      stdio: 'ignore',
    });
    child.unref();

    if (options.openBrowser && options.htmlReportPath && fs.existsSync(options.htmlReportPath)) {
      try {
        spawn('open', [options.htmlReportPath], { detached: true, stdio: 'ignore' }).unref();
      } catch {}
    }

    return true;
  } catch (err) {
    return false;
  }
}

/**
 * Dispatches Telegram photo with multipart image upload.
 */
function sendTelegramPhoto(botToken, chatId, photoPath, options = {}) {
  return new Promise((resolve) => {
    if (!botToken || !chatId || !photoPath || !fs.existsSync(photoPath)) {
      return resolve(false);
    }

    try {
      const fileBuffer = fs.readFileSync(photoPath);
      const filename = path.basename(photoPath);
      const ext = path.extname(photoPath).toLowerCase();
      const contentType = ext === '.jpg' || ext === '.jpeg' ? 'image/jpeg' : 'image/png';

      const boundary = `----ADLCFormBoundary${Date.now()}`;
      const fields = {
        chat_id: String(chatId),
        caption: options.caption || 'ADLC HITL Verification Evidence',
        parse_mode: options.parse_mode || 'Markdown',
      };
      if (options.reply_markup) {
        fields.reply_markup = options.reply_markup;
      }

      const postData = buildMultipartBody(
        fields,
        {
          fieldname: 'photo',
          filename,
          contentType,
          buffer: fileBuffer,
        },
        boundary
      );

      const reqOptions = {
        hostname: 'api.telegram.org',
        port: 443,
        path: `/bot${botToken}/sendPhoto`,
        method: 'POST',
        headers: {
          'Content-Type': `multipart/form-data; boundary=${boundary}`,
          'Content-Length': postData.length,
        },
      };

      const req = https.request(reqOptions, (res) => {
        let raw = '';
        res.on('data', (c) => (raw += c));
        res.on('end', () => resolve(res.statusCode >= 200 && res.statusCode < 300));
      });

      req.on('error', () => resolve(false));
      req.write(postData);
      req.end();
    } catch {
      resolve(false);
    }
  });
}

/**
 * Dispatches Discord webhook with attached screenshot image file.
 */
function sendDiscordPhoto(webhookUrl, photoPath, options = {}) {
  return new Promise((resolve) => {
    if (!webhookUrl || !photoPath || !fs.existsSync(photoPath)) {
      return resolve(false);
    }

    try {
      let parsedUrl;
      try {
        parsedUrl = new URL(webhookUrl);
      } catch {
        return resolve(false);
      }

      const fileBuffer = fs.readFileSync(photoPath);
      const filename = path.basename(photoPath);
      const ext = path.extname(photoPath).toLowerCase();
      const contentType = ext === '.jpg' || ext === '.jpeg' ? 'image/jpeg' : 'image/png';

      const boundary = `----ADLCDiscordBoundary${Date.now()}`;
      const payloadJson = options.payload || {
        embeds: [
          {
            title: options.title || 'ADLC HITL Verification Evidence',
            image: { url: `attachment://${filename}` },
          },
        ],
      };

      const fields = {
        payload_json: JSON.stringify(payloadJson),
      };

      const postData = buildMultipartBody(
        fields,
        {
          fieldname: 'files[0]',
          filename,
          contentType,
          buffer: fileBuffer,
        },
        boundary
      );

      const reqOptions = {
        hostname: parsedUrl.hostname,
        port: 443,
        path: parsedUrl.pathname + parsedUrl.search,
        method: 'POST',
        headers: {
          'Content-Type': `multipart/form-data; boundary=${boundary}`,
          'Content-Length': postData.length,
        },
      };

      const req = https.request(reqOptions, (res) => {
        resolve(res.statusCode >= 200 && res.statusCode < 300);
      });

      req.on('error', () => resolve(false));
      req.write(postData);
      req.end();
    } catch {
      resolve(false);
    }
  });
}

/**
 * Adaptive verification evidence dispatcher.
 * Routes evidence to local macOS Quick Look or remote Telegram/Discord channels based on presence.
 */
async function dispatchVerificationEvidence(evidence, options = {}) {
  const env = options.env || process.env;
  const mode = determinePresentationMode(options);
  const results = {
    mode,
    local: false,
    telegram: false,
    discord: false,
  };

  const screenshots = evidence.screenshots || [];
  const primaryScreenshot = screenshots.find((f) => fs.existsSync(f)) || screenshots[0];

  // 1. Local Presentation
  if (mode === 'local' || mode === 'both') {
    // Generate HTML report if requested or available
    if (options.html !== false) {
      const htmlPath = options.htmlReportPath || (options.target ? path.join(options.target, '.agents/verification_report.html') : null);
      if (htmlPath) {
        generateHtmlReport(evidence, htmlPath, options);
        evidence.htmlReportPath = htmlPath;
        results.htmlReport = htmlPath;
      }
    }

    if (screenshots.length > 0 || evidence.htmlReportPath) {
      results.local = presentLocalEvidence(evidence, options);
    }
  }

  // 2. Remote Presentation (Telegram / Discord)
  if (mode === 'remote' || mode === 'both') {
    if (env.TELEGRAM_BOT_TOKEN && env.TELEGRAM_CHAT_ID) {
      const tgPayload = buildTelegramPhotoPayload(evidence, env.TELEGRAM_CHAT_ID, options);
      if (primaryScreenshot && fs.existsSync(primaryScreenshot)) {
        results.telegram = await sendTelegramPhoto(
          env.TELEGRAM_BOT_TOKEN,
          env.TELEGRAM_CHAT_ID,
          primaryScreenshot,
          tgPayload
        );
      }
    }

    if (env.DISCORD_WEBHOOK_URL && primaryScreenshot && fs.existsSync(primaryScreenshot)) {
      const discordPayload = buildDiscordPhotoPayload(evidence, primaryScreenshot);
      results.discord = await sendDiscordPhoto(
        env.DISCORD_WEBHOOK_URL,
        primaryScreenshot,
        { payload: discordPayload }
      );
    }
  }

  return results;
}

module.exports = {
  parseIdleTime,
  getUserIdleTime,
  isUserPresent,
  extractEvidence,
  formatEvidenceCaption,
  buildTelegramPhotoPayload,
  buildDiscordPhotoPayload,
  buildMultipartBody,
  generateHtmlReport,
  determinePresentationMode,
  presentLocalEvidence,
  sendTelegramPhoto,
  sendDiscordPhoto,
  dispatchVerificationEvidence,
};
