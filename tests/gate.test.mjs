import test from 'node:test';
import assert from 'node:assert/strict';
import { Gate, isQuestion, riskOf, validSnapshot } from '../pi/gate.ts';

const evidence = { check: 'node --test: 8/8', behavior: 'Sandbox: retry giữ nguyên số dư', scope: 'Đối chiếu yêu cầu không ghi trùng' };
test('risk ignores injected skills and considers actual edited paths', () => {
  assert.equal(riskOf('Sửa typo\n\n[Prompt router] payment'), 'lite');
  assert.equal(riskOf('Thêm API'), 'standard');
  assert.equal(riskOf('Audit chỉ đọc loop-ledger.json'), 'standard');
  assert.equal(riskOf('Sửa ledger'), 'strict');
  const audit = new Gate('Chỉ đọc: audit payments');
  assert.equal(audit.risk, 'standard');
  audit.edit('src/app.ts');
  assert.equal(audit.risk, 'strict');
  assert.equal(riskOf('Sửa API hoàn tiền'), 'strict');
  const g = new Gate('Sửa typo');
  g.edit('src/payments/refund.ts');
  assert.equal(g.risk, 'strict');
});
test('a different or compound test cannot clear a failure, even after resume', () => {
  const g = new Gate('Sửa API');
  g.edit('api.ts');
  g.testResult('node --test a.js', true);
  const s = g.snapshot('fixture', 'paused');
  assert.ok(validSnapshot(s, 'fixture'));
  assert.ok(!validSnapshot({...s, rounds:-1}, 'fixture'));
  assert.ok(!validSnapshot(s, 'other'));
  assert.doesNotMatch(JSON.stringify(s), /a\.js/);
  const resumed = Gate.restore(s);
  resumed.record(evidence);
  resumed.testResult('node --test b.js', false);
  resumed.testResult('node --test a.js || true', false);
  assert.deepEqual(resumed.missing(), ['check']);
  resumed.testResult('node --test a.js', false, '# pass 1');
  assert.deepEqual(resumed.missing(), []);
  resumed.edit('api.ts');
  assert.deepEqual(resumed.missing(), ['check', 'real-test', 'scope']);
});

test('manual, warn and off never continue; retry bounds are enforced', () => {
  for (const [path,max] of [['readme.md',1],['api.ts',2],['payment.ts',2]]) {
    const g = new Gate('Sửa typo');
    g.edit(path);
    g.testResult('pytest',true);
    for (const mode of ['off','warn','manual']) assert.equal(g.next(mode),undefined);
    assert.equal(g.next('auto'),'repair');
    g.rounds = max;
    assert.equal(g.next('autopilot'),undefined);
    g.rounds = 0;
    g.testResult('pytest',true);
    assert.equal(g.next('auto'),undefined);
  }
});

test('auto requires observed test failure before retrying ordinary work', () => {
  const g = new Gate('Sửa API');
  g.edit('api.ts');
  g.repair = true;
  assert.equal(g.next('auto'), undefined);
  assert.equal(g.next('autopilot'), 'repair');
  g.testResult('pytest', true);
  assert.equal(g.next('auto'), 'repair');
  g.testResult('pytest', false);
  assert.equal(g.next('auto'), undefined);
});

test('review must start after edits and have a clean verdict', () => {
  const g = new Gate('Phân quyền');
  g.startReview('old');
  g.edit('a.ts');
  g.record(evidence);
  g.verdict('old', true);
  assert.deepEqual(g.missing(), ['independent review']);
  g.startReview('new');
  g.verdict('new', false);
  assert.ok(g.missing().length);
  g.verdict('new', true);
  assert.deepEqual(g.missing(), []);
  g.edit('b.ts');
  assert.equal(g.missing().length, 4);
});
test('blank claims do not count; standard needs behavior and lite needs scope', () => {
  const strict = new Gate('Sửa API hoàn tiền');
  strict.record({...evidence, behavior:'  '});
  assert.deepEqual(strict.missing(), ['real-test', 'independent review']);
  const g = new Gate('Sửa API');
  g.record({check: evidence.check, scope: ' '});
  assert.deepEqual(g.missing(), ['real-test', 'scope']);
  g.record({scope: evidence.scope, behavior: evidence.behavior});
  assert.deepEqual(g.missing(), []);
  const lite = new Gate('Sửa CSS');
  lite.record({check:'Kiểm tra CSS'});
  assert.deepEqual(lite.missing(), ['scope']);
  lite.record({scope: 'CSS matches request'});
  assert.deepEqual(lite.missing(), []);
});

test('legacy checkpoints resume and reports follow PHU_WORKFLOW_LANG', () => {
  const legacy = {key:'k', stage:'paused', risk:'high', rounds:1, failures:0, gaps:[], failedChecks:[]};
  assert.ok(validSnapshot(legacy, 'k'));
  assert.equal(Gate.restore(legacy).risk, 'strict');
  assert.ok(!validSnapshot({...legacy, risk:'tiny'}, 'k'));
  const g = new Gate('Sửa API');
  assert.equal(g.report(), 'Workflow [standard] · Missing: check, real-test, scope');
  process.env.PHU_WORKFLOW_LANG = 'vi';
  try { assert.equal(g.report(), 'Workflow [standard] · Thiếu: kiểm tra, real-test, đối chiếu yêu cầu'); }
  finally { delete process.env.PHU_WORKFLOW_LANG; }
});

const report = [
  '# 9. Proposed tiers',
  '| High | Thanh toán, phân quyền, dữ liệu quan trọng |',
  '```text', 'Workflow [high] · Missing: independent review', '```',
].join('\n');

test('multi-line and pasted questions are not treated as work', () => {
  assert.equal(isQuestion('không chạy workflow_check.\n\nSao cái này chạy mà lỗi quài vậy?'), true);
  assert.equal(isQuestion(`${report}\n\nGiải thích lại giúp tôi nói cái gì được không?`), true);
  assert.equal(isQuestion('Có bổ sung vào trong phu-workflow không?'), true);
  assert.equal(isQuestion('Tại sao test fail?\n\n[Prompt router] skills: x'), true);
  for (const s of ['Sửa giúp lỗi đăng nhập', 'Sửa giúp tôi được không?', 'Sao không sửa luôn đi?',
    'Giải thích và sửa lỗi này', 'Thêm nút lưu vào form.\n\nĐược không?', 'Okk nhé'])
    assert.equal(isQuestion(s), false, s);
});

test('prototype requests retain verification even when specifying CSS', () => {
  for (const request of ['Can you build a reading tracker prototype with CSS?',
    'Create a CSS dashboard', 'Tạo ứng dụng theo dõi sách bằng HTML và CSS']) {
    assert.equal(isQuestion(request), false);
    assert.equal(riskOf(request), 'standard');
  }
  assert.equal(isQuestion('How do I build a prototype?'), true);
  assert.equal(riskOf('Build a payment prototype with CSS'), 'strict');
  assert.equal(riskOf('Fix button CSS'), 'lite');
});

test('synthetic financial demos never bypass conservative runtime review', () => {
  for (const request of [
    'Build an isolated payment prototype with synthetic disposable data and no real effects',
    'Build a payment prototype with synthetic data and real payment integration',
    'Build a payment prototype with unclear data and effects',
  ]) {
    const gate = new Gate(request);
    assert.equal(gate.risk, 'strict', request);
    gate.edit('src/demo.ts');
    gate.record(evidence);
    assert.deepEqual(gate.missing(), ['independent review']);
    gate.blocked = true;
    assert.equal(gate.next('autopilot'), undefined);
  }
});

test('Markdown headings retain high-risk requests', () => {
  for (const request of ['# Implement refund retry for real payments\nDo not charge twice', '# Payments\nPrevent double charge']) {
    const gate = new Gate(request);
    assert.equal(gate.risk, 'strict');
    gate.edit('src/cart.ts');
    gate.record({check: 'passed', scope: 'matched'});
    assert.deepEqual(gate.missing(), ['real-test', 'independent review']);
  }
});

test('pasted tables and code do not raise risk', () => {
  assert.equal(riskOf(`${report}\n\nGiải thích lại giúp tôi`), 'standard');
  assert.equal(riskOf('Sửa luồng thanh toán bị trừ tiền 2 lần'), 'strict');
  assert.equal(riskOf('src/billing/refund.ts'), 'strict');
});

test('PASS text never overrides a failed script or a different test command', () => {
  const g = new Gate('Fix API');
  g.edit('app.js');
  g.testResult('node test.js', true, 'PASS: assertions');
  g.record(evidence);
  g.testResult('node --test', false, '# pass 2');
  assert.deepEqual(g.missing(), ['check']);
  assert.equal(g.next('auto'), 'repair');
  g.testResult('node test.js', false, 'PASS: assertions');
  assert.deepEqual(g.missing(), ['check']);
  g.record({check:'node test.js: persistence and invalid input assertions observed'});
  assert.deepEqual(g.missing(), []);
});

test('empty, skipped, dry and opaque runs never supply automatic evidence', () => {
  for (const [cmd, out] of [
    ['node --test', '# tests 0\n# pass 0'], ['node --test', 'ℹ pass 1\nℹ skipped 1'],
    ['node --test', 'ℹ pass 1\nℹ fail 1'], ['npm test', 'PASS'], ['node --test', ''],
    ['npm test -- --listTests', '2 passed'], ['pytest --collect-only','3 passed'],
    ['python -m unittest', 'Ran 0 tests in 0s\nOK'], ['node --test | echo', '# pass 3']
  ]) {
    const g = new Gate('Fix typo');
    g.edit('README.md');
    g.testResult(cmd, false, out);
    assert.ok(g.missing().includes('check'), cmd + ': ' + out);
    assert.equal(g.next('auto'), undefined);
  }
});

test('nonempty summaries and edits invalidate earlier evidence correctly', () => {
  for (const [cmd, out] of [['node --test', 'ℹ pass 1\nℹ skipped 0'], ['pytest', '=== 12 passed in 1s ==='],
    ['python -m unittest', 'Ran 3 tests in 0.1s\n\nOK'], ['cargo test', 'test result: ok. 2 passed; 0 failed']]) {
    const g = new Gate('Fix bug');
    g.edit('app.js');
    g.testResult(cmd, false, out);
    assert.deepEqual(g.missing(), ['real-test','scope']);
    g.edit('app.js');
    assert.ok(g.missing().includes('check'));
  }
});
