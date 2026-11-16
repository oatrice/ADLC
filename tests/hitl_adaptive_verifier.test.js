/**
 * TDD Unit Tests for ADLC Adaptive HITL Verification & Evidence Dispatcher
 * (Issue #5)
 */

const assert = require('assert');
const fs = require('fs');
const path = require('path');

// Target module under test
const hitl = require('../lib/hitl');

console.log('Running ADLC HITL Adaptive Verifier Tests...\n');

// Test 1: Presence Detection & Idle Time Parsing
{
  const mockIoregOutput = `
    | |   |   "HIDIdleTime" = 45123456789
    | |   |   "DeviceAddress" = 0
  `;
  const mockExec = () => mockIoregOutput;

  const idleSeconds = hitl.parseIdleTime(mockIoregOutput);
  assert.strictEqual(idleSeconds, 45, 'Idle time should be 45 seconds');

  // isUserPresent with threshold
  assert.strictEqual(hitl.isUserPresent(60, { idleSeconds: 45 }), true, 'User should be present at 45s idle (< 60s)');
  assert.strictEqual(hitl.isUserPresent(60, { idleSeconds: 120 }), false, 'User should be away at 120s idle (>= 60s)');
  assert.strictEqual(hitl.isUserPresent(30, { idleSeconds: 45 }), false, 'User should be away at 45s idle when threshold is 30s');
  console.log('  ✔ Test 1 passed: Presence detection & idle time parsing');
}

// Test 2: Evidence Extraction from Markdown
{
  const sampleMarkdown = `
# Manual Verification: Feature X

Verification steps for reviewer:
- [x] Step 1: Run unit tests with \`npm test\`
- [x] Step 2: Trigger Telegram webhook
- [ ] Step 3: Verify inline approval button

## Visual Evidence
![Dashboard UI](.agents/screenshots/dashboard.png)
![Mobile Approval Modal](.agents/screenshots/mobile_modal.jpg)
`;

  const evidence = hitl.extractEvidence(sampleMarkdown);

  assert.strictEqual(evidence.totalCount, 3, 'Should find 3 total steps');
  assert.strictEqual(evidence.completedCount, 2, 'Should find 2 completed steps');
  assert.strictEqual(evidence.percent, 67, 'Should calculate 67% complete');
  assert.strictEqual(evidence.screenshots.length, 2, 'Should find 2 screenshots');
  assert.strictEqual(evidence.screenshots[0], '.agents/screenshots/dashboard.png');
  assert.strictEqual(evidence.screenshots[1], '.agents/screenshots/mobile_modal.jpg');
  assert.strictEqual(evidence.steps.length, 3);
  assert.strictEqual(evidence.steps[0].text, 'Step 1: Run unit tests with `npm test`');
  assert.strictEqual(evidence.steps[0].checked, true);
  assert.strictEqual(evidence.steps[2].checked, false);
  console.log('  ✔ Test 2 passed: Evidence extraction from Markdown');
}

// Test 3: Caption Formatting for HITL Evidence
{
  const evidence = {
    title: 'Verification: Stage 3 Execution Plan',
    stage: 'Stage 3',
    totalCount: 2,
    completedCount: 2,
    percent: 100,
    screenshots: ['.agents/screenshots/run.png'],
    steps: [
      { text: 'Unit tests passed', checked: true },
      { text: 'E2E flow passed', checked: true },
    ],
  };

  const caption = hitl.formatEvidenceCaption(evidence);
  assert.ok(caption.includes('Verification: Stage 3 Execution Plan'), 'Caption contains title');
  assert.ok(caption.includes('2/2 (100%)'), 'Caption contains progress');
  assert.ok(caption.includes('Unit tests passed'), 'Caption contains steps');
  console.log('  ✔ Test 3 passed: Format evidence caption for Telegram/Discord');
}

// Test 4: Telegram Photo Payload & Inline Action Buttons
{
  const evidence = {
    title: 'HITL Gate: Stage 4 Evaluation Harness',
    stage: 'Stage 4',
    totalCount: 3,
    completedCount: 3,
    percent: 100,
    steps: [{ text: 'Deterministic test green', checked: true }],
  };

  const payload = hitl.buildTelegramPhotoPayload(evidence, '123456', {
    stage: 'stage_4',
    actionId: 'run_101',
  });

  assert.strictEqual(payload.chat_id, '123456');
  assert.ok(payload.caption.includes('HITL Gate'), 'Payload includes caption');
  assert.strictEqual(payload.parse_mode, 'Markdown');

  // Verify inline approval/rejection keyboard
  const keyboard = JSON.parse(payload.reply_markup);
  assert.ok(Array.isArray(keyboard.inline_keyboard), 'Must contain inline_keyboard');
  assert.strictEqual(keyboard.inline_keyboard[0][0].text, '✅ Approve');
  assert.strictEqual(keyboard.inline_keyboard[0][0].callback_data, 'adlc:approve:stage_4:run_101');
  assert.strictEqual(keyboard.inline_keyboard[0][1].text, '❌ Reject');
  assert.strictEqual(keyboard.inline_keyboard[0][1].callback_data, 'adlc:reject:stage_4:run_101');
  console.log('  ✔ Test 4 passed: Telegram photo payload with inline action buttons');
}

// Test 5: Discord Webhook Embed Payload with Screenshot Attachment
{
  const evidence = {
    title: 'HITL Verification: UI Components',
    stage: 'Stage 4',
    totalCount: 1,
    completedCount: 1,
    percent: 100,
    steps: [{ text: 'Screenshots captured', checked: true }],
  };

  const discordPayload = hitl.buildDiscordPhotoPayload(evidence, 'screenshot.png');
  assert.ok(Array.isArray(discordPayload.embeds), 'Discord payload should have embeds');
  assert.strictEqual(discordPayload.embeds[0].title, 'HITL Verification: UI Components');
  assert.strictEqual(discordPayload.embeds[0].image.url, 'attachment://screenshot.png');
  console.log('  ✔ Test 5 passed: Discord webhook embed payload with attachment reference');
}

// Test 6: Adaptive Dispatch Decision Logic
{
  const evidence = {
    title: 'Gate Approval',
    screenshots: ['test.png'],
    steps: [],
  };

  // Mock local & remote dispatch handlers
  let localCalled = false;
  let remoteCalled = false;

  const mockLocalPresenter = () => { localCalled = true; return true; };
  const mockRemoteDispatcher = async () => { remoteCalled = true; return { telegram: true }; };

  // Case A: User is present (< 60s idle) -> Should choose local mode
  localCalled = false;
  remoteCalled = false;
  const decisionA = hitl.determinePresentationMode({ idleSeconds: 15, threshold: 60 });
  assert.strictEqual(decisionA, 'local');

  // Case B: User is away (>= 60s idle) -> Should choose remote mode
  const decisionB = hitl.determinePresentationMode({ idleSeconds: 90, threshold: 60 });
  assert.strictEqual(decisionB, 'remote');

  // Case C: Explicit forced mode 'both'
  const decisionC = hitl.determinePresentationMode({ idleSeconds: 15, mode: 'both' });
  assert.strictEqual(decisionC, 'both');
  console.log('  ✔ Test 6 passed: Adaptive dispatch decision routing');
}

// Test 7: Multipart Form-Data Builder for Zero-Dependency Image Upload
{
  const boundary = '----ADLCBoundary' + Date.now();
  const fields = { chat_id: '12345', caption: 'Test Caption' };
  const fileField = {
    fieldname: 'photo',
    filename: 'test.png',
    contentType: 'image/png',
    buffer: Buffer.from('fake-image-bytes'),
  };

  const multipartBuffer = hitl.buildMultipartBody(fields, fileField, boundary);
  const multipartString = multipartBuffer.toString('utf8');

  assert.ok(multipartString.includes(`--${boundary}`), 'Contains boundary marker');
  assert.ok(multipartString.includes('name="chat_id"'), 'Contains field chat_id');
  assert.ok(multipartString.includes('12345'), 'Contains field value');
  assert.ok(multipartString.includes('filename="test.png"'), 'Contains file filename');
  assert.ok(multipartString.includes('Content-Type: image/png'), 'Contains Content-Type header');
  assert.ok(multipartString.includes(`--${boundary}--`), 'Contains closing boundary');
  console.log('  ✔ Test 7 passed: Multipart form-data body builder');
}

// Test 8: Generate Standalone HTML Verification & Test Result Report
{
  const evidence = {
    title: 'Verification Report: Feature Payment',
    stage: 'Stage 4: Evaluation',
    totalCount: 2,
    completedCount: 2,
    percent: 100,
    steps: [
      { text: 'Unit tests 100% green', checked: true },
      { text: 'Mock webhook verified', checked: true },
    ],
    screenshots: ['.agents/screenshots/test_screenshot.png'],
  };

  const tempHtmlPath = path.join(__dirname, 'test_report.tmp.html');
  const result = hitl.generateHtmlReport(evidence, tempHtmlPath);

  assert.ok(fs.existsSync(tempHtmlPath), 'HTML report file should be written');
  assert.ok(result.html.includes('Verification Report: Feature Payment'), 'Contains title');
  assert.ok(result.html.includes('Unit tests 100% green'), 'Contains test steps');
  assert.ok(result.html.includes('100%'), 'Contains percentage badge');
  assert.ok(result.html.includes('.agents/screenshots/test_screenshot.png'), 'Contains screenshot reference');

  // Clean up
  fs.unlinkSync(tempHtmlPath);
  console.log('  ✔ Test 8 passed: Standalone HTML verification report generation');
}

console.log('\nAll HITL Adaptive Verifier Tests Passed!');
