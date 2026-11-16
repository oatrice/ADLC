/**
 * TDD Unit Tests for ADLC Loop & Multi-Channel Notifier
 */

const assert = require('assert');
const path = require('path');

// Target module to be implemented
const notifier = require('../lib/notifier');

console.log('Running ADLC Loop & Notifier Tests...');

// Test 1: Message Formatting for Gate Events
{
  const pendingEvent = {
    type: 'GATE_PENDING',
    stage: 'Stage 3: Execution Plan',
    file: 'adlc/plan.md',
    actionRequired: 'Human approval needed before code changes.',
  };

  const formatted = notifier.formatMessage(pendingEvent);
  assert.ok(formatted.title.includes('ADLC Gate'), 'Title should include ADLC Gate');
  assert.ok(formatted.body.includes('Stage 3'), 'Body should mention Stage 3');
  assert.ok(formatted.body.includes('plan.md'), 'Body should mention file');
  console.log('  ✔ Test 1 passed: formatMessage handles GATE_PENDING');
}

// Test 2: Message Formatting for Approval Events
{
  const approvedEvent = {
    type: 'GATE_APPROVED',
    stage: 'Stage 3: Execution Plan',
    file: 'adlc/plan.md',
  };

  const formatted = notifier.formatMessage(approvedEvent);
  assert.ok(formatted.title.includes('Approved'), 'Title should indicate approval');
  assert.ok(formatted.body.includes('unblocked'), 'Body should mention unblocked');
  console.log('  ✔ Test 2 passed: formatMessage handles GATE_APPROVED');
}

// Test 3: Detect State Transition
{
  const prevState = {
    'plan.md': { pending: true, totalTasks: 5, completedTasks: 2 },
  };
  const nextState = {
    'plan.md': { pending: false, approved: true, totalTasks: 5, completedTasks: 5 },
  };

  const transitions = notifier.detectTransitions(prevState, nextState);
  assert.strictEqual(transitions.length, 1);
  assert.strictEqual(transitions[0].type, 'GATE_APPROVED');
  console.log('  ✔ Test 3 passed: detectTransitions identifies approval');
}

// Test 3.1: Detect Checklist Progress
{
  const prevState = {
    'plan.md': { pending: true, totalTasks: 5, completedTasks: 2, exists: true },
  };
  const nextState = {
    'plan.md': { pending: true, totalTasks: 5, completedTasks: 3, exists: true },
  };

  const transitions = notifier.detectTransitions(prevState, nextState);
  assert.strictEqual(transitions.length, 1);
  assert.strictEqual(transitions[0].type, 'TASK_PROGRESS');
  assert.strictEqual(transitions[0].progress, '3/5');
  console.log('  ✔ Test 3.1 passed: detectTransitions identifies task progress');
}

// Test 4: Payload creation for Telegram & Discord
{
  const event = {
    type: 'GATE_PENDING',
    stage: 'Stage 1: Intent',
    file: 'adlc/intent.md',
    actionRequired: 'Review 3-5 clarification questions.',
  };

  const tgPayload = notifier.buildTelegramPayload(event, '987654');
  assert.strictEqual(tgPayload.chat_id, '987654');
  assert.ok(tgPayload.text.includes('Stage 1'), 'Telegram payload should contain stage');

  const discordPayload = notifier.buildDiscordPayload(event);
  assert.ok(Array.isArray(discordPayload.embeds), 'Discord payload should have embeds');
  assert.strictEqual(discordPayload.embeds[0].title.includes('ADLC'), true);
  console.log('  ✔ Test 4 passed: Telegram and Discord payloads valid');
}

console.log('\nAll Notifier Tests Passed!');
