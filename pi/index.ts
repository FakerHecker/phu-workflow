import type { ExtensionAPI, ExtensionContext } from '@earendil-works/pi-coding-agent';
import { Type } from 'typebox';
import { Gate, fingerprint, requestText, routeOf, normalizeRisk, t, validSnapshot, type Mode, type Snapshot } from './gate.ts';

const checkpoint = 'phu-workflow-v1';
const modes: Mode[] = ['off', 'manual', 'warn', 'auto', 'autopilot'];
const usage = '/workflow manual | auto | autopilot | warn | status | resume | stop | off';
const modelKey = (ctx: ExtensionContext) => ctx.model && `${ctx.model.provider}/${ctx.model.id}`;
const key = (ctx: ExtensionContext) => fingerprint(JSON.stringify([ctx.cwd, ctx.sessionManager.getSessionId(), modelKey(ctx)]));

function latest(ctx: ExtensionContext) {
  const branch = ctx.sessionManager.getBranch();
  for (let i = branch.length - 1; i >= 0; i--) {
    const entry = branch[i];
    if (entry.type === 'message' && entry.message.role === 'user') break;
    if (entry.type === 'custom' && entry.customType === checkpoint)
      return validSnapshot(entry.data, key(ctx)) ? entry.data : undefined;
  }
}

export default function workflow(pi: ExtensionAPI) {
  if (process.env.PI_SUBAGENT_CHILD || process.env.PI_WORKFLOW === 'off') return;
  const initial = modes.find(m => m === (process.env.PI_WORKFLOW ?? 'auto')) ?? 'warn';
  let mode: Mode = initial;
  let gate: Gate | undefined;
  let sessionKey = '';
  let last = '';
  let reason = '';
  let saved = '';
  const quotas = new Map<string, { left: number; reset: number; at: number }>();
  const quota = (ctx: ExtensionContext) => {
    const q = quotas.get(ctx.model?.provider ?? '');
    const now = Date.now();
    if (!q || !(q.at <= now && now - q.at < 300000 && q.reset > now && q.reset <= now + 18000000 && q.left >= 0 && q.left <= 100)) return;
    return q.left;
  };
  pi.events.on('quota:five-hour', data => {
    const q = data as { provider: string; left: number; reset: number; at: number };
    if (q?.provider && [q.left, q.reset, q.at].every(Number.isFinite)) quotas.set(q.provider, q);
  });
  pi.on('after_provider_response', (e, ctx) => {
    if (e.status >= 400 && gate) gate.blocked = true;
    if (ctx.model?.provider !== 'openai-codex') return;
    for (const window of ['primary', 'secondary']) {
      const prefix = `x-codex-${window}-`;
      if (e.headers[prefix + 'window-minutes'] === '300' && e.headers[prefix + 'used-percent']?.trim()) {
        quotas.set('openai-codex', { left: 100 - Number(e.headers[prefix + 'used-percent']),
          reset: Number(e.headers[prefix + 'reset-at']) * 1000, at: Date.now() });
      }
    }
  });

  function reset() { gate = undefined; last = ''; saved = ''; sessionKey = ''; }
  pi.on('session_start', () => { reset(); mode = initial; quotas.clear(); });
  pi.on('session_tree', reset);
  pi.registerCommand('workflow', {
    description: usage,
    async handler(args, ctx) {
      const action = args.trim() || 'status';
      const notice = (s: string) => ctx.ui.notify(s, 'info');
      if (action === 'stop') {
        if (!gate || ctx.isIdle()) return notice(t('No workflow is running.', 'Không có lượt workflow đang chạy.'));
        gate.blocked = true;
        ctx.abort();
        return notice(t('Stop requested. Edits are not reverted.', 'Đã yêu cầu dừng lượt hiện tại. Không hoàn tác thay đổi.'));
      }
      if (action === 'status') {
        const s = !gate && !last ? latest(ctx) : undefined;
        const status = s ? `${s.stage} · ${normalizeRisk(s.risk)} · ${s.rounds} ${t('rounds', 'vòng')} · ${s.gaps.join(', ')}` : t('No checkpoint.', 'Chưa có checkpoint.');
        return notice(`${mode} · ${gate?.report() ?? (last || status)}`);
      }
      if (!ctx.isIdle()) return notice(t('Wait for this turn or use /workflow stop.', 'Chờ lượt hiện tại kết thúc hoặc dùng /workflow stop.'));
      if (modes.includes(action as Mode)) {
        mode = action as Mode;
        gate = undefined;
        return notice(t(`Workflow: ${mode} for this session.`, `Workflow: ${mode} trong phiên này.`));
      }
      if (action !== 'resume') return notice(usage);
      const s = latest(ctx);
      if (!s || s.stage === 'done' || !['auto','autopilot'].includes(mode))
        return notice(t('Resume needs auto/autopilot and an unfinished checkpoint on this session branch, directory and model.',
          'Cần checkpoint chưa xong, đúng phiên, nhánh, thư mục và model, ở auto/autopilot.'));
      if (!ctx.model || !ctx.isProjectTrusted() || quota(ctx) === 0 || ctx.hasPendingMessages())
        return notice(t('Check model, project trust, quota and queue before resuming.', 'Chưa thể tiếp tục: kiểm tra model, quyền dự án, quota và hàng đợi.'));
      if (s.failures >= 2 || s.rounds >= (normalizeRisk(s.risk) === 'lite' ? 1 : 2))
        return notice(t('Retry limit reached. Diagnose before a new request.', 'Đã chạm giới hạn. Cần đánh giá nguyên nhân và yêu cầu mới.'));
      pi.sendMessage({ customType: 'workflow-resume', display: true,
        content: t('Resume the previous request. Recheck scope, permissions, quota, diff and tests. Ask if context is missing. Do not reuse evidence or approvals.',
          'Tiếp tục yêu cầu trước trong nhánh này. Trước khi sửa, xác minh lại yêu cầu gốc, quyền, quota, diff và trạng thái test. Nếu thiếu ngữ cảnh thì hỏi. Không dùng lại bằng chứng hoặc quyền duyệt cũ.') }, { triggerTurn: true });
    },
  });
  pi.on('before_agent_start', (e, ctx) => {
    if (mode === 'off') return;
    // Pi prepends the entire guide (including high-risk examples) to /skill requests.
    let request = '';
    if (e.messageType === 'user') {
      request = requestText(e.prompt);
      gate = new Gate(request);
    } else if (e.message.customType === 'workflow-resume') {
      const s = latest(ctx);
      if (!s || s.stage === 'done') return;
      gate = Gate.restore(s);
      gate.rounds++;
    } else return;
    sessionKey = key(ctx);
    saved = '';
    reason = '';
    if (mode === 'manual') return;
    const route = e.messageType === 'user' ? routeOf(request) : undefined;
    if (route === 'answer' || route === 'read-only') return;
    if (mode === 'auto' && route && route !== 'strict') {
      if (route === 'lite') return;
      const journey = route === 'complex'
        ? t(' Run the entry point, failure/recovery and reopen saved state. Use safe fixtures before marking checks unknown.',
            ' Chạy luồng chính, thử lỗi và phục hồi, mở lại dữ liệu. Thử dữ liệu mẫu an toàn trước khi báo chưa kiểm.')
        : '';
      return { message: { customType: 'workflow-policy', display: false,
        content: t('Standard: batch checks. After edits workflow_check(behavior, scope, check unless recorded). No Git/migration self-approval.',
          'Standard: kiểm thử và đối chiếu yêu cầu. Sau sửa workflow_check(behavior, scope, check nếu chưa ghi nhận). Không tự duyệt Git/migration.') + journey } };
    }
    const plan = mode === 'autopilot' ? t(' Plan, inspect the diff and verify acceptance.', ' Lập kế hoạch, kiểm diff và nghiệm thu.') : '';
    return { message: { customType: 'workflow-policy', display: false,
      content: `Workflow ${mode} (${gate.risk}).${plan} ` + t('After final edit: workflow_check with passing evidence; report changedPath immediately for external edits. Strict: phu-production-gaps, phu-real-test and authorized independent review. Without review delegation permission, continue safe authorized implementation and tests; hand off the final diff for review, then set blocked=true and report review pending. Other missing permission, quota, model, environment or clarification: block affected work, set blocked=true and report. Never self-approve Git/migrations.',
        'Sau sửa cuối: workflow_check với bằng chứng đạt; ngoài edit/write báo changedPath ngay. Strict: phu-production-gaps (phát hiện lỗi và phục hồi dữ liệu), phu-real-test, review độc lập theo quyền. Thiếu quyền giao review: tiếp tục triển khai và kiểm thử an toàn trong phạm vi được phép; bàn giao diff cuối để review, sau đó đặt blocked=true và báo chờ review. Thiếu quyền khác, quota, model, môi trường hoặc cần hỏi: chặn phần bị ảnh hưởng, đặt blocked=true và báo thiếu. Không tự duyệt Git/migration.') } };
  });
  pi.on('tool_result', e => {
    if (!gate) return;
    if (e.toolName === 'bash') {
      const output = e.content.map(part => part.type === 'text' ? part.text : '').join('\n');
      gate.testResult(String(e.input.command ?? ''), e.isError, output);
    }
    if (!e.isError && (e.toolName === 'edit' || e.toolName === 'write')) gate.edit(String(e.input.path ?? ''));
    if (e.isError && (e.toolName === 'subagent' || e.toolName.endsWith('delegate_task'))) gate.blocked = true;
  });
  pi.events.on('workflow:review-start', id => {
    if (typeof id === 'string') gate?.startReview(id);
  });
  pi.events.on('workflow:review-verdict', data => {
    const result = data as { id: string; ok: boolean };
    if (result?.id) gate?.verdict(result.id, result.ok === true);
  });
  pi.registerTool({
    name: 'workflow_check', label: 'Workflow',
    description: 'Passing evidence only. External edit: changedPath immediately resets checks. Blocker: blocked=true stops retries. repair: reproduced in-scope failure only.',
    parameters: Type.Object({
      changedPath: Type.Optional(Type.String()), highRisk: Type.Optional(Type.Boolean()),
      blocked: Type.Optional(Type.Boolean()), repair: Type.Optional(Type.Boolean()),
      check: Type.Optional(Type.String({ description: 'Command, exit, assertions unless auto-recorded' })),
      behavior: Type.Optional(Type.String({ description: 'Environment, action, expected vs actual' })),
      scope: Type.Optional(Type.String({ description: 'Criteria vs results' })),
    }),
    async execute(_id, params) {
      const { changedPath, highRisk, blocked, repair, ...evidence } = params;
      if (gate) {
        if (changedPath) gate.edit(changedPath);
        if (highRisk) gate.risk = 'strict';
        if (blocked) gate.blocked = true;
        if (repair) { gate.active = true; gate.repair = true; }
        else if (evidence.check?.trim()) gate.repair = false;
        if (Object.keys(evidence).length) gate.record(evidence);
      }
      return { content: [{ type: 'text', text: gate?.report() ?? t('Workflow inactive.', 'Workflow không hoạt động.') }], details: {} };
    },
  });

  function draft(stage: Snapshot['stage']) {
    if (!gate || !['auto','autopilot'].includes(mode)) return;
    if (!gate.active && mode !== 'autopilot') return;
    const data = gate.snapshot(sessionKey, stage);
    const signature = JSON.stringify(data);
    if (signature === saved) return;
    saved = signature;
    return { type: 'custom' as const, customType: checkpoint, data };
  }
  pi.on('turn_end', e => {
    const entry = draft('running');
    if (entry) return { entries: [...e.entries, entry] };
  });
  pi.on('agent_before_settle', (e, ctx) => {
    if (!gate?.active) return;
    if (e.outcome !== 'completed') { gate.blocked = true; return; }
    if (e.continue || ctx.hasPendingMessages()) return;
    const next = gate.next(mode);
    if (!next) return;
    const left = quota(ctx);
    if (!ctx.model || key(ctx) !== sessionKey || !ctx.isProjectTrusted()) reason = t('Check model and project trust.', 'Kiểm tra model và quyền dự án.');
    else if (left === undefined) reason = t('Five-hour quota unknown.', 'Chưa xác minh quota 5h.');
    else if (left === 0) reason = t('Five-hour quota exhausted.', 'Đã hết quota 5h.');
    if (reason) {
      gate.blocked = true;
      return;
    }
    gate.rounds++;
    const entry = draft('running');
    const action = next === 'repair'
      ? t('Reproduce, diagnose, fix narrowly if safe and rerun the failing case.', 'Tái hiện, tìm nguyên nhân, sửa tối thiểu nếu an toàn, chạy lại đúng ca lỗi.')
      : t('Verify missing evidence only. Stay in scope.', 'Chỉ kiểm chứng các mục thiếu, không mở rộng phạm vi.');
    return { entries: [...e.entries, ...(entry ? [entry] : []), {
      type: 'custom_message' as const, customType: 'workflow-next', display: false,
      content: t(`Round ${gate.rounds}. ${action} ${gate.report()}. No self-approval or retry without permission and new evidence. Set blocked and explain blockers. Update workflow_check before finishing.`,
        `Vòng ${gate.rounds}. ${action} ${gate.report()}. Không tự duyệt, không lặp khi thiếu quyền hoặc bằng chứng mới. Nếu bị chặn, đặt blocked và báo lý do. Cập nhật workflow_check trước khi kết thúc.`),
    }], continue: true };
  });
  pi.on('agent_settled', (e, ctx) => {
    const current = gate;
    if (!current || (!current.active && !saved)) { gate = undefined; return; }
    const paused = e.aborted || current.blocked || (current.active && current.missing().length > 0);
    if (!current.active) {
      gate = undefined;
      pi.appendEntry(checkpoint, current.snapshot(sessionKey, paused ? 'paused' : 'done'));
      return;
    }
    const entry = draft(paused ? 'paused' : 'done');
    gate = undefined;
    if (entry) pi.appendEntry(entry.customType, entry.data);
    if (paused && current.failures >= 2) reason = t('Two failed checks. Stop and diagnose.', 'Hai lần kiểm tra lỗi. Dừng để đánh giá nguyên nhân.');
    last = `${paused ? t('Paused', 'Tạm dừng') : t('Evidence recorded', 'Đủ khai báo')} · ${current.rounds} ${t('rounds', 'vòng')} · ${current.report()} ${reason}`.trim();
    if (ctx.hasUI && paused && mode !== 'manual') ctx.ui.notify(last, 'warning');
  });
}
