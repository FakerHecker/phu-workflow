import { createHash } from 'node:crypto';

export type Mode = 'off' | 'manual' | 'warn' | 'auto' | 'autopilot';
export type Risk = 'lite' | 'standard' | 'strict';
export type Snapshot = {
  key: string; risk: Risk; rounds: number; failures: number;
  stage: 'running' | 'paused' | 'done'; gaps: string[]; failedChecks: string[];
};
// Checkpoints written before the three-tier rename still resume.
const LEGACY_RISK: Record<string, Risk> = { low: 'lite', medium: 'standard', high: 'strict' };
export const normalizeRisk = (value: unknown): Risk | undefined => {
  if (value === 'lite' || value === 'standard' || value === 'strict') return value;
  return typeof value === 'string' ? LEGACY_RISK[value] : undefined;
};
export const t = (en: string, vi: string) => process.env.PHU_WORKFLOW_LANG === 'vi' ? vi : en;
const GAP_VI: Record<string, string> = { check: 'kiểm tra', 'independent review': 'review độc lập', scope: 'đối chiếu yêu cầu' };
export const fingerprint = (s: string) => createHash('sha256').update(s).digest('hex');
export function validSnapshot(value: unknown, key: string): value is Snapshot {
  const s = value as Snapshot;
  return s?.key === key && normalizeRisk(s.risk) !== undefined &&
    ['running','paused','done'].includes(s.stage) && Array.isArray(s.gaps) &&
    Array.isArray(s.failedChecks) && s.failedChecks.every(id => typeof id === 'string' && /^[a-f0-9]{64}$/.test(id)) &&
    [s.rounds, s.failures].every(n => Number.isInteger(n) && n >= 0 && n <= 2);
}

export function isTest(command: string) {
  const cmd = command.trim();
  if (/[;&|`$<>\r\n]/.test(cmd) || /(?:^|\s)--(?:help|version|watch|list(?:Tests)?|dry-run|collect-only)(?:[=\s]|$)/i.test(cmd)) return false;
  return /^(?:node --test|(?:npm|pnpm|yarn|bun) (?:run )?test|(?:python3? -m )?(?:pytest|unittest)|go test|cargo test|npx (?:vitest|jest|playwright test)|node (?:\.\/)?test\.[cm]?js|python3? (?:\.\/)?test(?:_\w+)?\.py)(?:\s|$)/.test(cmd);
}

function summary(output: string) {
  const text = output.replace(/\x1b\[[0-9;]*m/g, '');
  if (/\b(?:[1-9]\d* (?:skipped|failed|ignored|pending)|(?:skipped|ignored|todo|fail(?:ed)?)[:= ]+[1-9]\d*|no tests? (?:found|ran)|Ran 0 tests|pass 0)\b/i.test(text)) return 'incomplete';
  if (/^(?:#|ℹ)\s+pass [1-9]\d*\s*$|\b[1-9]\d* passed\b|^Ran [1-9]\d* tests? in [^\n]*\n\s*OK\s*$/m.test(text)) return 'passed';
  return 'unknown';
}

type Evidence = { check?: string; behavior?: string; scope?: string };

// Strip one leading Pi expansion for classification only. Never alter the model's prompt.
export function requestText(prompt: string) {
  return prompt.replace(/^<skill name="phu-[a-z0-9-]+" location="[^"\r\n]+">[\s\S]*?\r?\n<\/skill>(?:\r?\n|$)\s*/, '');
}

const readOnly = (s: string) => /^(?:chỉ đọc|chỉ lập kế hoạch|read[- ]only|plan only|review only)(?:\s|:|,|$)/i.test(s.trim());
const ownText = (input: string) => input.split(/\n\n\[(?:Prompt router|Skill đã nạp)/, 1)[0].normalize('NFC');
// Fenced code, quoted text and table rows do not decide intent or risk; risk keeps headings.
const stripPasted = (s: string, keepHeadings = false) => s.replace(/```[\s\S]*?(?:```|$)/g, '\n').split('\n')
  .filter(line => !/^\s*(?:\||>)/.test(line) && (keepHeadings || !/^\s*#/.test(line))).join('\n');
const ACTION = /(?:^|\s)(?:sửa|đổi|cập nhật|thêm|xóa|xoá|tạo|làm|viết|cài|tối ưu|triển khai|chạy|bật|tắt|fix|edit|update|implement|run|delete|add|write|install|deploy|refactor|commit|push|merge)(?=\s|[.,?!:]|$)/;
const BUILD_REQUEST = /^(?:(?:can|could|would) you )?(?:please )?(?:build|create|make)\s/;
const WHY = /^(?:tại sao|vì sao|sao|why)(?=\s|[,?]|$)/;
const ASK_START = /^(?:cho (?:tôi|mình|anh|em) hỏi|giải thích|có phải|what|how|is|are|does|do|can)(?=\s|[,?:]|$)/;
const ASK_END = /(?:là gì|thì sao|như thế nào|thế nào|đúng không|phải không|được không|bao nhiêu|vậy|gì|nào|chưa|không)\s*\?*$|\?$/;
const IMPERATIVE = /(?:^|\s)(?:giúp|hãy|luôn|please)(?=\s|[.,?!]|$)|(?:^|\s)đi\s*[.!?]*$/;

export function isQuestion(input: string) {
  const parts = stripPasted(ownText(input)).toLowerCase().split(/\n\s*\n/).map(p => p.trim()).filter(Boolean);
  const s = parts.pop()?.replace(/\s+/g, ' ') ?? '';
  if (!s) return false;
  // "Why does this fail when it runs?" asks why; verbs there describe, not command.
  if (WHY.test(s)) return !(ACTION.test(s) && IMPERATIVE.test(s));
  if (BUILD_REQUEST.test(s) || ACTION.test(s)) return false;
  if (ASK_START.test(s)) return true;
  // A bare "OK?" after written instructions is approval, not a question.
  const earlier = parts.join('\n').split('\n').map(l => l.replace(/^\s*(?:[-*+]|\d+[.)])\s*/, ''));
  return ASK_END.test(s) && !earlier.some(l => ACTION.test(' ' + l.trim().split(/\s+/).slice(0, 2).join(' ')));
}

export function riskOf(input: string): Risk {
  const s = stripPasted(ownText(input.replace(/\bloop-ledger\.json\b/gi, 'loop-log')), true)
    .replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase().replace(/[_-]/g, ' ');
  if (/thanh toán|hoàn tiền|chuyển tiền|số dư|phân quyền|xác thực|đăng nhập|dữ liệu quan trọng|xóa dữ liệu|xoá dữ liệu|xóa hàng loạt|xoá hàng loạt|ghi đè dữ liệu|phục hồi dữ liệu|trạng thái đơn|\b(payments?|refunds?|billing|balances?|payouts?|auth|login|authentication|authorization|permissions?|rbac|migrations?|migrate|webhooks?|ledger|truncate|drop table|backfill)\b/.test(s)) return 'strict';
  if (/\b(prototype|mvp)\b|dựng bản mẫu|tạo ứng dụng/.test(s) || BUILD_REQUEST.test(s.trim())) return 'standard';
  if ((/\b(typo|css|scss|less|readme|markdown|padding|margin|spacing|font|icon)\b|chính tả|giao diện nhỏ|sửa ui nhỏ|đổi màu|căn lề|\.(md|css|scss)$/.test(s)) && !/\b(api|crud|backend|database|schema|storage|logic)\b|lưu dữ liệu|nghiệp vụ/.test(s)) return 'lite';
  return 'standard';
}

// Complexity affects verification depth, never safety tier or retry budget.
export function routeOf(request: string) {
  if (readOnly(request)) return 'read-only';
  if (isQuestion(request)) return 'answer';
  const risk = riskOf(request);
  if (risk !== 'standard') return risk;
  const s = stripPasted(ownText(request)).trim().toLowerCase();
  const product = /\b(?:app|application|launcher|dashboard|website|tracker|prototype|mvp)\b|ứng dụng|bản mẫu/;
  return product.test(s) && (BUILD_REQUEST.test(s) || /^(?:implement|develop|tạo|viết|làm|dựng|xây dựng)\s/.test(s))
    ? 'complex' : 'standard';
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
    this.readOnly = readOnly(prompt);
    this.risk = this.readOnly ? 'standard' : this.requestedRisk;
  }

  snapshot(key: string, stage: Snapshot['stage']): Snapshot {
    return { key, stage, risk: this.risk, rounds: this.rounds, failures: this.failures,
      gaps: this.missing(), failedChecks: [...this.failing] };
  }

  static restore(s: Snapshot) {
    const g = new Gate('');
    g.active = true;
    g.risk = normalizeRisk(s.risk) ?? 'standard';
    g.rounds = s.rounds;
    g.failures = s.failures;
    g.failing = new Set(s.failedChecks);
    return g;
  }

  testResult(command: string, failed: boolean, output = '') {
    if (!this.active || !isTest(command) || typeof failed !== 'boolean') return;
    const id = fingerprint(command.trim());
    if (failed) {
      this.failing.add(id);
      this.failures = Math.min(2, this.failures + 1);
      this.repair = true;
      delete this.evidence.check;
    } else {
      const result = summary(output);
      if (result !== 'passed') delete this.evidence.check;
      if (result === 'incomplete') return;
      this.failing.delete(id);
      if (!this.failing.size) {
        if (result === 'passed') this.evidence.check = 'test command succeeded';
        this.repair = false;
      }
    }
  }

  next(mode: Mode) {
    if (!this.active || this.blocked || this.failures >= 2 || this.rounds >= (this.risk === 'lite' ? 1 : 2)) return;
    if (mode !== 'auto' && mode !== 'autopilot') return;
    if (this.failing.size || (this.repair && (mode === 'autopilot' || this.risk === 'strict'))) return 'repair';
    if (mode === 'autopilot' && !this.rounds && this.missing().some(g => g !== 'independent review')) return 'verify';
  }

  edit(path: string) {
    this.active = true;
    const risk = this.requestedRisk === 'strict' ? 'strict' : riskOf(path);
    if (risk === 'strict' || this.risk === 'lite') this.risk = risk;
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
    if (this.risk !== 'lite' && !this.evidence.behavior?.trim()) gaps.push('real-test');
    if (this.risk === 'strict' && (!this.reviews.size || [...this.reviews.values()].includes(false))) gaps.push('independent review');
    if (!this.evidence.scope?.trim()) gaps.push('scope');
    return gaps;
  }

  report() {
    const gaps = this.missing();
    const names = gaps.map(g => t(g, GAP_VI[g] ?? g)).join(', ');
    return `Workflow [${this.risk}] · ${gaps.length ? t('Missing: ', 'Thiếu: ') + names : t('Evidence recorded, not independently verified', 'Đủ mục khai báo, chưa xác minh tự động')}`;
  }
}
