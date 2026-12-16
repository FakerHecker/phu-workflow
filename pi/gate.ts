import { createHash } from 'node:crypto';

export type Mode = 'off' | 'manual' | 'warn' | 'auto' | 'autopilot';
type Risk = 'low' | 'medium' | 'high';
export type Snapshot = {
  key: string; risk: Risk; rounds: number; failures: number;
  stage: 'running' | 'paused' | 'done'; gaps: string[]; failedChecks: string[];
};
export const fingerprint = (s: string) => createHash('sha256').update(s).digest('hex');
export function validSnapshot(value: unknown, key: string): value is Snapshot {
  const s = value as Snapshot;
  return s?.key === key && ['low','medium','high'].includes(s.risk) &&
    ['running','paused','done'].includes(s.stage) && Array.isArray(s.gaps) &&
    Array.isArray(s.failedChecks) && s.failedChecks.every(id => typeof id === 'string' && /^[a-f0-9]{64}$/.test(id)) &&
    [s.rounds, s.failures].every(n => Number.isInteger(n) && n >= 0 && n <= 2);
}

export function isTest(command: string) {
  return /^(?:node --test|(?:npm|pnpm|yarn|bun) (?:run )?test|(?:python3? -m )?(?:pytest|unittest)|go test|cargo test|npx (?:vitest|jest|playwright test))(?:\s|$)/.test(command.trim()) && !/[;&|`$<>\r\n]/.test(command.trim());
}
type Evidence = { check?: string; behavior?: string; scope?: string };

export function isQuestion(input: string) {
  const s = input.split(/\n\n\[(?:Prompt router|Skill đã nạp)/, 1)[0].trim().normalize('NFC').toLowerCase();
  if (/\n|(?:^|\s)(?:sửa|đổi|cập nhật|thêm|xóa|xoá|tạo|làm|tối ưu|triển khai|chạy|bật|tắt|fix|edit|update|implement|run|delete|add)(?=\s|[.,?!:]|$)/.test(s)) return false;
  return /^(?:cho (?:tôi|mình|anh) hỏi|tại sao|vì sao|giải thích|what is|why |how does )|(?:là gì|thì sao|như thế nào|đúng không|bao nhiêu)\s*\?*$/i.test(s);
}

export function riskOf(input: string): Risk {
  const s = input.replace(/\bloop-ledger\.json\b/gi, 'loop-log').split(/\n\n\[(?:Prompt router|Skill đã nạp)/, 1)[0]
    .normalize('NFC').replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase().replace(/[_-]/g, ' ');
  if (/thanh toán|hoàn tiền|chuyển tiền|số dư|phân quyền|xác thực|xóa dữ liệu|xoá dữ liệu|trạng thái đơn|\b(payments?|refunds?|billing|balances?|payouts?|auth|authentication|authorization|permissions?|rbac|migrations?|migrate|webhooks?|ledger)\b/.test(s)) return 'high';
  if (/\b(typo|css|readme|markdown)\b|chính tả|\.md$/.test(s) && !/\b(api|crud|backend|database)\b/.test(s)) return 'low';
  return 'medium';
}

export class Gate {
  risk: Risk;
  readonly readOnly: boolean;
  private readonly requestedRisk: Risk;
  active = false;
  rounds = 0;
  failures = 0;
  blocked = false;
  repair = false;
  private failing = new Set<string>();
  private evidence: Evidence = {};
  private reviews = new Map<string, boolean>();

  constructor(prompt: string) {
    this.requestedRisk = riskOf(prompt);
    this.readOnly = /^(?:chỉ đọc|read[- ]only)(?:\s|:|,|$)/i.test(prompt.trim());
    this.risk = this.readOnly ? 'medium' : this.requestedRisk;
  }

  snapshot(key: string, stage: Snapshot['stage']): Snapshot {
    return { key, stage, risk: this.risk, rounds: this.rounds, failures: this.failures,
      gaps: this.missing(), failedChecks: [...this.failing] };
  }

  static restore(s: Snapshot) {
    const g = new Gate('');
    g.active = true;
    g.risk = s.risk;
    g.rounds = s.rounds;
    g.failures = s.failures;
    g.failing = new Set(s.failedChecks);
    return g;
  }

  testResult(command: string, failed: boolean) {
    if (!this.active || !isTest(command) || typeof failed !== 'boolean') return;
    const id = fingerprint(command.trim());
    if (failed) {
      this.failing.add(id);
      this.failures = Math.min(2, this.failures + 1);
      this.repair = true;
      delete this.evidence.check;
    } else {
      this.failing.delete(id);
      if (!this.failing.size) {
        this.evidence.check = 'test command succeeded';
        this.repair = false;
      }
    }
  }

  next(mode: Mode) {
    if (!this.active || this.blocked || this.failures >= 2 || this.rounds >= (this.risk === 'low' ? 1 : 2)) return;
    if (mode !== 'auto' && mode !== 'autopilot') return;
    if (this.failing.size || (this.repair && (mode === 'autopilot' || this.risk === 'high'))) return 'repair';
    if (mode === 'autopilot' && !this.rounds && this.missing().some(g => g !== 'independent review')) return 'verify';
  }

  edit(path: string) {
    this.active = true;
    const risk = this.requestedRisk === 'high' ? 'high' : riskOf(path);
    if (risk === 'high' || this.risk === 'low') this.risk = risk;
    this.evidence = {};
    this.reviews.clear();
  }

  record(evidence: Evidence) {
    this.active = true;
    this.evidence = { ...this.evidence, ...evidence };
  }

  startReview(id: string) { this.reviews.set(id, false); }
  verdict(id: string, ok: boolean) {
    if (this.reviews.has(id)) this.reviews.set(id, ok);
  }

  missing() {
    const gaps: string[] = [];
    if (this.failing.size || this.repair || !this.evidence.check?.trim()) gaps.push('check');
    if (this.risk !== 'low' && !this.evidence.behavior?.trim()) gaps.push('real-test');
    if (this.risk === 'high' && (!this.reviews.size || [...this.reviews.values()].includes(false))) gaps.push('independent review');
    if (!this.evidence.scope?.trim()) gaps.push('scope');
    return gaps;
  }

  report() {
    const gaps = this.missing();
    return `Workflow [${this.risk}] · ${gaps.length ? 'Missing: ' + gaps.join(', ') : 'Evidence recorded, not independently verified'}`;
  }
}
