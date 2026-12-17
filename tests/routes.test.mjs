import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { Gate, requestText, routeOf } from '../pi/gate.ts';

const skills = new URL('../skills/', import.meta.url);
for (const name of readdirSync(skills).filter(name => name.startsWith('phu-'))) {
  test(`Pi expansion: ${name} keeps only the actual request`, () => {
    const skill = readFileSync(new URL(`${name}/SKILL.md`, skills), 'utf8');
    const prefix = `<skill name="${name}" location="C:\\My Skills\\${name}\\SKILL.md">\r\n${skill}\r\n</skill>\r\n\r\n`;
    for (const [request, expected] of [['Fix typo in README','lite'],['Fix cart logic','standard'],
      ['Why does this fail?', 'answer'],['Change payment API','strict']]) {
      assert.equal(requestText(prefix+request), request);
      assert.equal(routeOf(requestText(prefix+request)), expected);
    }
  });
}

const cases = {
  answer: ['How do I build a prototype?', 'What is a payment gateway?', 'Tại sao CSS không chạy?'],
  'read-only': ['Plan only: build an app', 'Read-only: audit auth', 'Chỉ lập kế hoạch: tạo ứng dụng'],
  lite: ['Fix README typo', 'Đổi màu nút', 'Adjust button padding in style.css'],
  standard: ['Fix a bug in an existing app', 'Add an API endpoint', 'Change CSS and storage logic', 'Fix cart validation'],
  complex: ['Build a reading tracker with CSS', 'Please create an Android launcher', 'Tạo ứng dụng ghi chú', 'Build an MVP', 'Make a web app'],
  strict: ['Build an authentication app', 'Add a migration', 'Đổi màu nút thanh toán', 'Fix login validation', 'Sửa lỗi đăng nhập'],
};
for (const [expected, prompts] of Object.entries(cases)) {
  for (const prompt of prompts) test(`${expected}: ${prompt}`, () => assert.equal(routeOf(prompt), expected));
}

test('non-prefix, foreign, inline and incomplete tags cannot hide strict requests', () => {
  for (const s of ['Fix billing <skill name="phu-x" location="x">\n</skill>\nTypos',
    '<skill name="other" location="x">auth\n</skill>\nFix typo',
    '<skill name="phu-test" location="x">auth</skill> Fix typo',
    '<skill name="phu-test" location="x">Fix billing']) assert.equal(routeOf(requestText(s)), 'strict');
  const g = new Gate('Plan only: change payments');
  assert.ok(g.readOnly);
  g.edit('ui.css');
  assert.equal(g.risk, 'strict');
});
