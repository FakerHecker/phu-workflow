"""Run real Pi against scripted loopback completions, without external credentials."""
import json
import os
from pathlib import Path
import shutil
import sys
import subprocess
import tempfile
import threading
import time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer


class Fixture(BaseHTTPRequestHandler):
    def log_message(self, *_):
        pass

    def do_POST(self):
        body = json.loads(self.rfile.read(int(self.headers['Content-Length'])))
        index = len(self.server.sizes)
        messages = json.dumps(body.get('messages', []))
        self.server.saw_prototype_route |= '../phu-prototype/SKILL.md' in messages
        self.server.sizes.append(len(json.dumps(body, ensure_ascii=False).encode()))
        name, args = self.server.plan[index] if index < len(self.server.plan) else (None, {})
        delta = {'role': 'assistant', 'content': 'stop'}
        if name:
            delta = {'role': 'assistant', 'tool_calls': [{'id': f'call_{index}', 'index': 0, 'type': 'function',
                     'function': {'name': name, 'arguments': json.dumps(args)}}]}
        self.send_response(200)
        self.send_header('Content-Type', 'text/event-stream')
        self.end_headers()
        for data, end in [(delta, None), ({}, 'tool_calls' if name else 'stop')]:
            chunk = {'id': 'fixture', 'model': 'local', 'object': 'chat.completion.chunk', 'created': 1,
                     'choices': [{'index': 0, 'delta': data, 'finish_reason': end}]}
            self.wfile.write(('data: ' + json.dumps(chunk) + '\n\n').encode())
        self.wfile.write(b'data: [DONE]\n\n')


NO_POLICY = ('What is auto mode?', 'Fix a typo in the README')


def run(server, mode, plan, left=80, resume=False, prompt='Fix the failing fixture test', lang=None):
    server.plan, server.sizes = plan, []
    server.saw_prototype_route = False
    with tempfile.TemporaryDirectory() as tmp:
        root = Path(tmp)
        provider = {'baseUrl': f'http://127.0.0.1:{server.server_port}/v1', 'api': 'openai-completions',
                    'apiKey': 'local-fixture', 'models': [{'id': 'local', 'contextWindow': 65536, 'maxTokens': 2048}]}
        (root / 'models.json').write_text(json.dumps({'providers': {'fixture': provider}}))
        quota = root / 'fixture.ts'
        quota.write_text("export default pi => pi.on('before_agent_start', () => { pi.events.emit('quota:five-hour', "
                         "{provider:'fixture',left:" + str(left) + ",at:Date.now(),reset:Date.now()+60000}); });")
        installer = Path(__file__).resolve().parents[1] / 'install.py'
        subprocess.run([sys.executable, str(installer), str(root / 'skills'), '--profile', 'core', '--with-pi'],
                       check=True, capture_output=True)
        args = [shutil.which('pi.cmd') or 'pi', '--offline', '--approve', '--no-mcp',
                '--no-skills', '--skill', str(root / 'skills/phu-workflow'), '--no-prompt-templates', '--no-context-files', '--no-themes', '--session-dir',
                str(root / 'sessions'), '-e', str(quota), '--provider', 'fixture',
                '--model', 'local', '-p', prompt]
        env = {**os.environ, 'PI_CODING_AGENT_DIR': tmp, 'PI_WORKFLOW': mode, 'NO_PROXY': '127.0.0.1'}
        env.pop('PI_SUBAGENT_CHILD', None)
        env.pop('PHU_WORKFLOW_LANG', None)
        if lang:
            env['PHU_WORKFLOW_LANG'] = lang
        start = time.monotonic()
        p = subprocess.run(args, cwd=tmp, env=env, stdin=subprocess.DEVNULL, capture_output=True, timeout=45, encoding='utf8', errors='replace')
        assert p.returncode == 0, p.stderr[-700:]
        if resume:
            assert len(server.sizes) == 3
            session = next((root/'sessions').rglob('*.jsonl'))
            quota.write_text(quota.read_text().replace('left:0', 'left:80'))
            with subprocess.Popen(args[:-2] + ['--session', str(session), '--mode', 'rpc'], cwd=tmp, env=env,
                                  stdin=subprocess.PIPE, stdout=subprocess.PIPE, encoding='utf8', errors='replace') as rpc:
                timer = threading.Timer(30, rpc.kill)
                timer.start()
                try:
                    print(json.dumps({'type': 'prompt', 'message': '/workflow resume'}), file=rpc.stdin, flush=True)
                    for line in rpc.stdout:
                        if json.loads(line).get('type') == 'agent_settled':
                            break
                    rpc.communicate(timeout=10)
                    assert rpc.returncode == 0 and len(server.sizes) == 7, (rpc.returncode, len(server.sizes))
                finally:
                    timer.cancel()
        rows = [json.loads(line) for f in (root/'sessions').rglob('*.jsonl') for line in f.read_text(encoding='utf8').splitlines()]
        if mode == 'auto':
            policies = [r for r in rows if r.get('customType') == 'workflow-policy']
            assert bool(policies) == (prompt not in NO_POLICY)
            if policies and lang == 'vi' and 'cart bug' in prompt:
                assert 'kiểm thử và đối chiếu yêu cầu' in policies[-1]['content'], policies[-1]['content']
            if policies and 'isolated payment prototype' in prompt:
                policy = policies[-1]['content']
                assert 'continue safe authorized implementation and tests' in policy
                assert 'then set blocked=true and report review pending' in policy
        points = [r['data'] for r in rows if r.get('customType') == 'phu-workflow-v1']
        errors = [r['message']['toolName'] for r in rows if r.get('message', {}).get('isError')]
        print(mode, left, 'calls', len(server.sizes), 'request bytes', sum(server.sizes), 'seconds', round(time.monotonic()-start, 2), 'errors', errors, 'last', json.dumps(points[-1:]))
        return len(server.sizes), points, errors


def main():
    write = lambda code: ('write', {'path': 'fixture.test.js', 'content': code})
    test = ('bash', {'command': 'node --test fixture.test.js'})
    fail = [write('throw Error("fixture")'), test, (None, {})]
    repair = [write('require("node:assert").equal(2+2,4)'), test,
              ('workflow_check', {'scope': 'fixture assertion passes', 'behavior': 'node asserts 2+2 equals 4'}), (None, {})]
    with ThreadingHTTPServer(('127.0.0.1', 0), Fixture) as server:
        threading.Thread(target=server.serve_forever, daemon=True).start()
        try:
            for prompt in NO_POLICY:
                assert run(server, 'auto', [(None, {})], prompt=prompt) == (1, [], [])
            assert run(server, 'auto', [(None, {})], prompt='Fix a cart bug', lang='vi')[0] == 1
            calls, points, errors = run(server, 'auto', [repair[0], ('workflow_check', {'repair': True}), (None, {})])
            assert calls == 3 and not errors and points[-1]['stage'] == 'paused'
            calls, points, errors = run(server, 'auto', repair, prompt='/skill:phu-workflow Fix a cart bug')
            assert calls == 4 and not errors and points[-1]['stage'] == 'done' and not points[-1]['gaps']
            for task, risk in [('Fix a cart bug', 'standard'), ('Fix refund logic', 'strict')]:
                calls, points, errors = run(server, 'auto', [repair[0], (None, {})],
                                            prompt='/skill:phu-workflow ' + task)
                assert calls == 2 and not errors and points[-1]['risk'] == risk
                assert ('independent review' in points[-1]['gaps']) == (risk == 'strict')
            for prompt in ['# Implement refund retry for real payments\nDo not charge twice',
                           'Build an isolated payment prototype with synthetic data']:
                calls, points, errors = run(server, 'auto', [repair[0],
                    ('workflow_check', {'check': 'fixture passed', 'scope': 'matched'}), (None, {})], prompt=prompt)
                assert not errors and points[-1]['risk'] == 'strict' and points[-1]['stage'] == 'paused'
                assert 'real-test' in points[-1]['gaps'] and 'independent review' in points[-1]['gaps']
            reads = [('read', {'path': f'skills/phu-{name}/SKILL.md'})
                     for name in ('prototype', 'ui-ux', 'antislop', 'backend')]
            calls, points, errors = run(server, 'auto', reads[:1] + repair,
                                        prompt='/skill:phu-workflow Build a local reading tracker')
            assert calls == 5 and not errors and server.saw_prototype_route
            assert points[-1]['stage'] == 'done' and not points[-1]['gaps']
            calls, points, errors = run(server, 'auto', reads + [repair[0], (None, {})],
                                        prompt='/skill:phu-workflow Can you build a reading tracker prototype with CSS?')
            assert calls == 6 and not errors and server.saw_prototype_route
            assert points[-1]['risk'] == 'standard'
            for command, script, expected in [
                ('node test.js', 'console.log("PASS");process.exitCode=1', ['bash']),
                ('node --test', '', []),
            ]:
                steps = [('write', {'path': 'test.js' if script else 'note.txt', 'content': script or 'empty suite'}),
                         ('bash', {'command': command}), repair[2], (None, {})]
                _, points, errors = run(server, 'auto', steps, left=0)
                assert errors == expected and points[-1]['stage'] == 'paused' and 'check' in points[-1]['gaps']
            for mode, left in [('off', 80), ('manual', 80), ('auto', 0), ('auto', 1), ('auto', 25), ('auto', 80), ('autopilot', 80)]:
                calls, points, errors = run(server, mode, fail + repair, left)
                assert errors == ['bash']
                if mode in ('off', 'manual'):
                    assert calls == 3 and not points
                elif left == 0:
                    assert calls == 3 and points[-1]['stage'] == 'paused'
                else:
                    assert calls == 7 and points[-1]['stage'] == 'done' and points[-1]['rounds'] == 1
            calls, points, errors = run(server, 'auto', fail + [test, (None, {})])
            assert calls == 5 and errors == ['bash', 'bash'] and points[-1]['failures'] == 2
            assert points[-1]['stage'] == 'paused'
            calls, points, _ = run(server, 'autopilot', [repair[0], test, (None, {}), repair[2], (None, {})])
            assert calls == 5 and points[-1]['stage'] == 'done' and points[-1]['rounds'] == 1
            _, points, _ = run(server, 'auto', fail + repair, 0, resume=True)
            assert points[-1]['stage'] == 'done' and points[-1]['rounds'] == 1
        finally:
            server.shutdown()


if __name__ == '__main__':
    main()
