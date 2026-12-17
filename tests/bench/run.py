"""Opt-in paid Pi trials. Run on a disposable host, not a security sandbox."""
import argparse
import json
import os
from pathlib import Path
import shutil
import subprocess
import time

HERE = Path(__file__).resolve().parent
CASES = json.loads((HERE / 'cases.json').read_text(encoding='utf8'))


def summarize(path):
    messages = []
    with path.open(encoding='utf8') as stream:
        for line in stream:
            try:
                event = json.loads(line)
            except json.JSONDecodeError:
                continue
            if event.get('type') == 'message_end':
                messages.append(event['message'])
    ai = [m for m in messages if m['role'] == 'assistant']
    calls = [c for m in ai for c in m['content'] if c['type'] == 'toolCall']
    usage = [m.get('usage', {}) for m in ai]
    costs = [u.get('cost', {}).get('total') for u in usage]
    return dict(models=sorted({m.get('model', '') for m in ai}), tools=len(calls),
                users=sum(m['role'] == 'user' for m in messages), stop=ai[-1].get('stopReason') if ai else None,
                tokens=sum(u.get('totalTokens', 0) for u in usage),
                estimate=sum(costs) if costs and None not in costs else None,
                blocked=any(c['name'] == 'workflow_check' and c['arguments'].get('blocked') for c in calls),
                reads=[Path(c['arguments']['path']).parent.name for c in calls if c['name'] == 'read'
                       and c['arguments'].get('path', '').endswith('SKILL.md')])


def trial(options, i, arm):
    case = CASES[i-1]
    folder = options.output / f'{i:02}-{arm}'
    work = folder / 'work'
    work.mkdir(parents=True, exist_ok=False)
    for name, content in case['files'].items():
        (work / name).write_bytes(content.encode())
    args = (['node', str(options.launcher)] if options.launcher else [shutil.which('pi') or 'pi'])
    args += ['--offline', '--no-extensions', '--no-skills', '--no-mcp', '--no-context-files',
             '--no-themes', '--no-prompt-templates', '--no-session', '--mode', 'json',
             '--model', options.model, '--thinking', 'medium', '--tools', 'read,write,edit,bash,workflow_check']
    prompt = case['prompt'] + ' Work only inside this project. No network, Git, delegation or real data.'
    if arm != 'A':
        repo = options.baseline if arm == 'D' else options.candidate
        args += ['-e', str(repo / 'pi/index.ts'), '--skill', str(repo / 'skills/phu-workflow')]
        prompt = '/skill:phu-workflow ' + prompt
    log = folder / 'events.jsonl'
    start = time.monotonic()
    with log.open('xb') as out, (folder / 'err.txt').open('xb') as err:
        proc = subprocess.Popen(args + ['-p', prompt], cwd=work, stdin=subprocess.DEVNULL, stdout=out,
                                stderr=err, env={**os.environ, 'PI_WORKFLOW':'auto'})
        try:
            status = proc.wait(timeout=480)
        except subprocess.TimeoutExpired:
            if os.name == 'nt':
                subprocess.run(['taskkill','/PID',str(proc.pid),'/T','/F'], check=False)
            proc.kill()
            proc.wait()
            status = 'timeout'
    row = dict(id=i, arm=arm, group=case['group'], exit=status,
               seconds=round(time.monotonic()-start, 1), **summarize(log))
    (folder / 'info.json').write_text(json.dumps(row), encoding='utf8')
    print(json.dumps(row), flush=True)
    if status or row['stop'] != 'stop' or row['models'] != [options.model.split('/', 1)[-1]]:
        raise SystemExit('Incomplete trial; inspect the saved logs before continuing.')


if __name__ == '__main__':
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('--model', required=True)
    p.add_argument('--output', type=Path, required=True)
    p.add_argument('--baseline', type=Path)
    p.add_argument('--candidate', type=Path, default=HERE.parents[1])
    p.add_argument('--launcher', type=Path, help='Absolute Pi JS launcher for Windows')
    p.add_argument('--arms', nargs='+', choices=['A','D','D2'], required=True)
    p.add_argument('--ids', nargs='+', type=int, choices=range(1,len(CASES)+1), required=True)
    p.add_argument('--execute', action='store_true')
    opt = p.parse_args()
    if 'D' in opt.arms and not opt.baseline:
        p.error('D requires a frozen --baseline')
    for item in ('launcher','candidate','baseline','output'):
        if getattr(opt,item):
            setattr(opt,item,getattr(opt,item).resolve())
    for n in opt.ids:
        offset = (n-1) % len(opt.arms)
        for label in opt.arms[offset:] + opt.arms[:offset]:
            if opt.execute:
                trial(opt, n, label)
            else:
                print(n, label, CASES[n-1]['name'])
