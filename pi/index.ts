import type { ExtensionAPI, ExtensionContext } from '@earendil-works/pi-coding-agent';
import { Type } from 'typebox';
import { Gate, fingerprint, isQuestion, validSnapshot, type Mode, type Snapshot } from './gate.ts';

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
        if (!gate || ctx.isIdle()) return notice('No workflow is running.');
        gate.blocked = true;
        ctx.abort();
        return notice('Stop requested. Edits are not reverted.');
      }
      if (action === 'status') {
        const s = !gate && !last ? latest(ctx) : undefined;
        const status = s ? `${s.stage} · ${s.risk} · ${s.rounds} rounds · ${s.gaps.join(', ')}` : 'No checkpoint.';
        return notice(`${mode} · ${gate?.report() ?? (last || status)}`);
      }
      if (!ctx.isIdle()) return notice('Wait for this turn or use /workflow stop.');
      if (modes.includes(action as Mode)) {
        mode = action as Mode;
        gate = undefined;
        return notice(`Workflow: ${mode} for this session.`);
      }
      if (action !== 'resume') return notice(usage);
      const s = latest(ctx);
      if (!s || s.stage === 'done' || !['auto','autopilot'].includes(mode))
        return notice('Resume needs auto/autopilot and an unfinished checkpoint on this session branch, directory and model.');
      if (!ctx.model || !ctx.isProjectTrusted() || quota(ctx) === 0 || ctx.hasPendingMessages())
        return notice('Check model, project trust, quota and queue before resuming.');
      if (s.failures >= 2 || s.rounds >= (s.risk === 'low' ? 1 : 2))
        return notice('Retry limit reached. Diagnose before a new request.');
      pi.sendMessage({ customType: 'workflow-resume', display: true,
        content: 'Resume the previous request. Recheck scope, permissions, quota, diff and tests. Ask if context is missing. Do not reuse evidence or approvals.' }, { triggerTurn: true });
    },
  });
  pi.on('before_agent_start', (e, ctx) => {
    if (mode === 'off') return;
    // Pi prepends the entire guide (including high-risk examples) to /skill requests.
    let request = '';
    if (e.messageType === 'user') {
      request = e.prompt.replace(/^<skill name="phu-workflow" location="[^"]*">[\s\S]*?\n<\/skill>\s*/, '');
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
    if (gate.readOnly && e.messageType === 'user') return;
    if (mode === 'auto' && gate.risk !== 'high' && e.messageType === 'user') {
      if (isQuestion(request)) return;
      const fields = gate.risk === 'low' ? 'check, scope' : 'check, scope, behavior';
      return { message: { customType: 'workflow-policy', display: false,
        content: `After edits: workflow_check(${fields}), passing evidence only. External edit: report changedPath immediately. Blocked: blocked=true. No Git/migration self-approval.` } };
    }
    const plan = mode === 'autopilot' ? ' Plan, inspect the diff and verify acceptance.' : '';
    return { message: { customType: 'workflow-policy', display: false,
      content: `Workflow ${mode} (${gate.risk}).${plan} After final edit: workflow_check with passing evidence; report changedPath immediately for external edits. High: phu-production-gaps and authorized independent review. Missing permission, quota, model, environment or clarification: blocked=true and report. Never self-approve Git/migrations.` } };
  });
  pi.on('tool_result', e => {
    if (!gate) return;
    if (e.toolName === 'bash') gate.testResult(String(e.input.command ?? ''), e.isError);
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
    description: 'Check gaps. Report only passing evidence. changedPath resets evidence after external edits. blocked stops automatic continuation. repair requests a safe in-scope fix for a reproduced failure.',
    parameters: Type.Object({
      changedPath: Type.Optional(Type.String()), highRisk: Type.Optional(Type.Boolean()),
      blocked: Type.Optional(Type.Boolean()), repair: Type.Optional(Type.Boolean()),
      check: Type.Optional(Type.String({ description: 'Check command and observed result' })),
      behavior: Type.Optional(Type.String({ description: 'Environment, action, expected and observed outcome' })),
      scope: Type.Optional(Type.String({ description: 'Acceptance criteria matched to outcomes' })),
    }),
    async execute(_id, params) {
      const { changedPath, highRisk, blocked, repair, ...evidence } = params;
      if (gate) {
        if (changedPath) gate.edit(changedPath);
        if (highRisk) gate.risk = 'high';
        if (blocked) gate.blocked = true;
        if (repair) { gate.active = true; gate.repair = true; }
        else if (evidence.check?.trim()) gate.repair = false;
        if (Object.keys(evidence).length) gate.record(evidence);
      }
      return { content: [{ type: 'text', text: gate?.report() ?? 'Workflow inactive.' }], details: {} };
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
    if (!ctx.model || key(ctx) !== sessionKey || !ctx.isProjectTrusted()) reason = 'Check model and project trust.';
    else if (left === undefined) reason = 'Five-hour quota unknown.';
    else if (left === 0) reason = 'Five-hour quota exhausted.';
    if (reason) {
      gate.blocked = true;
      return;
    }
    gate.rounds++;
    const entry = draft('running');
    const action = next === 'repair' ? 'Reproduce, diagnose, fix narrowly if safe and rerun the failing case.' : 'Verify missing evidence only. Stay in scope.';
    return { entries: [...e.entries, ...(entry ? [entry] : []), {
      type: 'custom_message' as const, customType: 'workflow-next', display: false,
      content: `Round ${gate.rounds}. ${action} ${gate.report()}. No self-approval or retry without permission and new evidence. Set blocked and explain blockers. Update workflow_check before finishing.`,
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
    if (paused && current.failures >= 2) reason = 'Two failed checks. Stop and diagnose.';
    last = `${paused ? 'Paused' : 'Evidence recorded'} · ${current.rounds} rounds · ${current.report()} ${reason}`.trim();
    if (ctx.hasUI && paused && mode !== 'manual') ctx.ui.notify(last, 'warning');
  });
}
