import test from 'node:test';
import assert from 'node:assert/strict';
import { Gate, riskOf, validSnapshot } from '../pi/gate.ts';

const evidence = { check: 'node --test: 8/8', behavior: 'Sandbox: retry giữ nguyên số dư', scope: 'Đối chiếu yêu cầu không ghi trùng' };
test('risk ignores injected skills and considers actual edited paths', () => {
  assert.equal(riskOf('Sửa typo\n\n[Prompt router] payment'), 'low');
  assert.equal(riskOf('Thêm API'), 'medium');
  assert.equal(riskOf('Audit chỉ đọc loop-ledger.json'), 'medium');
  assert.equal(riskOf('Sửa ledger'), 'high');
  const audit = new Gate('Chỉ đọc: audit payments');
  assert.equal(audit.risk, 'medium');
  audit.edit('src/app.ts');
  assert.equal(audit.risk, 'high');
  assert.equal(riskOf('Sửa API hoàn tiền'), 'high');
  const g = new Gate('Sửa typo');
  g.edit('src/payments/refund.ts');
  assert.equal(g.risk, 'high');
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
  resumed.testResult('node --test a.js', false);
  assert.deepEqual(resumed.missing(), []);
  resumed.edit('api.ts');
  assert.equal(resumed.missing().length,3);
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
test('blank claims do not count; medium needs behavior; low needs scope and check', () => {
  const g = new Gate('Sửa API');
  g.record({...evidence, behavior:'  '});
  assert.deepEqual(g.missing(), ['real-test']);
  const low = new Gate('Sửa CSS');
  low.record({scope:'Đã so yêu cầu', check:'Kiểm tra CSS'});
  assert.deepEqual(low.missing(), []);
});
