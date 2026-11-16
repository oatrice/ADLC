/**
 * ADLC Multi-Channel Notifier
 * Supports macOS desktop notifications, Telegram Bot API, and Discord Webhooks
 */

const https = require('https');
const { execSync } = require('child_process');
const hitl = require('./hitl');

function formatMessage(event) {
  if (event.type === 'GATE_PENDING') {
    return {
      title: `🛑 ADLC Gate: ${event.stage} Requires Approval`,
      body: `Stage: ${event.stage}\nArtifact: ${event.file}\nAction: ${event.actionRequired || 'Human approval required before code changes.'}`,
    };
  }

  if (event.type === 'GATE_APPROVED') {
    return {
      title: `✅ ADLC Gate: ${event.stage} Approved`,
      body: `Stage: ${event.stage}\nArtifact: ${event.file}\nStatus: Approved by human lead. Pipeline unblocked and proceeding.`,
    };
  }

  if (event.type === 'TASK_PROGRESS') {
    return {
      title: `📝 ADLC Progress: ${event.stage} (${event.progress})`,
      body: `Stage: ${event.stage}\nArtifact: ${event.file}\nChecklist: ${event.progress} tasks completed (${event.percent}%).`,
    };
  }

  return {
    title: `ℹ ADLC Notification: ${event.stage || 'General'}`,
    body: event.body || 'ADLC status update.',
  };
}

function detectTransitions(prevState, nextState) {
  const transitions = [];

  for (const file of Object.keys(nextState)) {
    const prev = prevState[file] || {};
    const curr = nextState[file];

    if (!curr || curr.exists === false) continue;

    // Transition 1: Gate became approved
    if (prev.pending && curr.approved) {
      transitions.push({
        type: 'GATE_APPROVED',
        stage: curr.stage || file,
        file: `adlc/${file}`,
      });
    }
    // Transition 2: Gate became pending (unapproved)
    else if ((prev.approved && !curr.approved) || (!prev.pending && curr.pending && !prev.exists)) {
      transitions.push({
        type: 'GATE_PENDING',
        stage: curr.stage || file,
        file: `adlc/${file}`,
        actionRequired: curr.actionRequired || 'Human sign-off required.',
      });
    }
    // Transition 3: Task checklist items toggled
    else if (prev.completedTasks !== undefined && prev.completedTasks !== curr.completedTasks) {
      transitions.push({
        type: 'TASK_PROGRESS',
        stage: curr.stage || file,
        file: `adlc/${file}`,
        progress: `${curr.completedTasks}/${curr.totalTasks}`,
        percent: Math.round((curr.completedTasks / (curr.totalTasks || 1)) * 100),
      });
    }
  }

  return transitions;
}

function buildTelegramPayload(event, chatId) {
  const msg = formatMessage(event);
  const text = `*${msg.title}*\n\n${msg.body}\n\n_Repository: ADLC Lifecycle_`;
  return {
    chat_id: String(chatId),
    text,
    parse_mode: 'Markdown',
  };
}

function buildDiscordPayload(event) {
  const msg = formatMessage(event);
  const isPending = event.type === 'GATE_PENDING';
  const color = isPending ? 0xffaa00 : 0x00cc66; // Orange or Green

  return {
    embeds: [
      {
        title: msg.title,
        description: msg.body,
        color,
        footer: { text: 'ADLC Autonomous Gatekeeper' },
        timestamp: new Date().toISOString(),
      },
    ],
  };
}

function sendMacOS(title, body) {
  if (process.platform !== 'darwin') return false;
  try {
    const escapedTitle = title.replace(/"/g, '\\"');
    const escapedBody = body.replace(/"/g, '\\"').replace(/\n/g, ' ');
    const script = `display notification "${escapedBody}" with title "${escapedTitle}" sound name "Glass"`;
    execSync(`osascript -e '${script}'`, { stdio: 'ignore' });
    // Sound backup in case visual banner is silenced by macOS Focus/DND mode
    try {
      execSync('afplay /System/Library/Sounds/Glass.aiff &', { stdio: 'ignore' });
    } catch {}
    return true;
  } catch (err) {
    return false;
  }
}

function sendTelegram(botToken, chatId, payload) {
  return new Promise((resolve, reject) => {
    if (!botToken || !chatId) return resolve(false);

    const postData = JSON.stringify(typeof payload === 'string' ? { chat_id: String(chatId), text: payload } : payload);
    const options = {
      hostname: 'api.telegram.org',
      port: 443,
      path: `/bot${botToken}/sendMessage`,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(postData),
      },
    };

    const req = https.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => (data += chunk));
      res.on('end', () => resolve(res.statusCode >= 200 && res.statusCode < 300));
    });

    req.on('error', (err) => resolve(false));
    req.write(postData);
    req.end();
  });
}

function sendDiscord(webhookUrl, payload) {
  return new Promise((resolve) => {
    if (!webhookUrl) return resolve(false);

    const postData = JSON.stringify(payload);
    let parsedUrl;
    try {
      parsedUrl = new URL(webhookUrl);
    } catch {
      return resolve(false);
    }

    const options = {
      hostname: parsedUrl.hostname,
      port: 443,
      path: parsedUrl.pathname + parsedUrl.search,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(postData),
      },
    };

    const req = https.request(options, (res) => {
      resolve(res.statusCode >= 200 && res.statusCode < 300);
    });

    req.on('error', () => resolve(false));
    req.write(postData);
    req.end();
  });
}

async function dispatchAll(event, env = process.env) {
  const msg = formatMessage(event);
  const results = {
    macos: false,
    telegram: false,
    discord: false,
  };

  // 1. macOS
  results.macos = sendMacOS(msg.title, msg.body);

  // 2. Telegram
  if (env.TELEGRAM_BOT_TOKEN && env.TELEGRAM_CHAT_ID) {
    const tgPayload = buildTelegramPayload(event, env.TELEGRAM_CHAT_ID);
    results.telegram = await sendTelegram(env.TELEGRAM_BOT_TOKEN, env.TELEGRAM_CHAT_ID, tgPayload);
  }

  // 3. Discord
  if (env.DISCORD_WEBHOOK_URL) {
    const dcPayload = buildDiscordPayload(event);
    results.discord = await sendDiscord(env.DISCORD_WEBHOOK_URL, dcPayload);
  }

  return results;
}

module.exports = {
  formatMessage,
  detectTransitions,
  buildTelegramPayload,
  buildDiscordPayload,
  sendMacOS,
  sendTelegram,
  sendDiscord,
  dispatchAll,
  hitl,
};
