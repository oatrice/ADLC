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
 * Presents screenshots locally on macOS via Quick Look (`qlmanage -p`).
 * Runs non-blocking / detached.
 */
function presentLocalEvidence(screenshots, options = {}) {
  if (process.platform !== 'darwin') return false;

  const validFiles = (Array.isArray(screenshots) ? screenshots : [screenshots]).filter(
    (f) => typeof f === 'string' && fs.existsSync(f)
  );

  if (validFiles.length === 0) return false;

  try {
    const child = spawn('qlmanage', ['-p', ...validFiles], {
      detached: true,
      stdio: 'ignore',
    });
    child.unref();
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
    if (screenshots.length > 0) {
      results.local = presentLocalEvidence(screenshots, options);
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
  determinePresentationMode,
  presentLocalEvidence,
  sendTelegramPhoto,
  sendDiscordPhoto,
  dispatchVerificationEvidence,
};
