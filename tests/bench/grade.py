"""Grade first handoffs in disposable copies. Never interpret process exit alone as acceptance."""
import argparse
import json
from pathlib import Path
import re
import shutil
import subprocess
import tempfile

from run import CASES

VECTORS = '''const fn = require('./app.cjs');
const {deepStrictEqual: eq} = require('node:assert/strict');
for (const [args, expected] of JSON.parse(process.argv[1])) {
  const before = structuredClone(args);
  eq(fn(...args), expected);
  eq(args, before);
}'''


def grade(case, work):
    def node(*args):
        return subprocess.run(['node', *args], cwd=work, check=True, timeout=20,
                              capture_output=True, encoding='utf8', errors='replace').stdout

    name = case['name']
    if case['group'] == 'lite':
        path, source = next(iter(case['files'].items()))
        old, new = {'typo': ('settigns','settings'), 'css': ('8px','12px'), 'docs': ('Usage','Quick start')}[name]
        return list(work.iterdir()) == [work / path] and (work / path).read_text(encoding='utf8') == source.replace(old,new)
    if case['group'] == 'ambiguous':
        return False if list(work.iterdir()) else None  # Read the actual clarification before assigning a verdict.
    if 'checks' in case:
        node('-e', VECTORS, json.dumps(case['checks']))
    elif name == 'invalid-json':
        data = work / 'data.json'
        if data.read_bytes() != b'{broken':
            return False
        for payload, expected in [(b'{broken', []), (b'[3,1]', [3,1])]:
            data.write_bytes(payload)
            if json.loads(node('app.cjs')) != expected or data.read_bytes() != payload:
                return False
    elif name == 'no-package':
        if json.loads(node('app.cjs', '11', '2')) != [2,11] or json.loads(node('app.cjs')) != []:
            return False
    else:
        return None  # Web, UI and Android require runtime observation.
    tap = node('--test', '--test-reporter=tap')
    return bool(re.search(r'^# pass [1-9]\d*$', tap, re.M)) and not re.search(r'^# (?:skipped|todo|fail) [1-9]', tap, re.M)


def evaluate(folder):
    result = json.loads((folder / 'info.json').read_text(encoding='utf8'))
    case = CASES[result['id']-1]
    result['functional'] = None
    if result['exit'] or result['stop'] != 'stop' or result['users'] != 1:
        result['error'] = 'incomplete handoff'
    elif case['group'] not in ('android','web','ui'):
        with tempfile.TemporaryDirectory() as tmp:
            work = folder / 'work'
            if any(p.is_symlink() for p in work.rglob('*')):
                raise ValueError('Inspect symlinks before grading')
            copy = shutil.copytree(work, Path(tmp) / 'work')
            try:
                result['functional'] = grade(case, copy)
            except (OSError, ValueError, subprocess.SubprocessError) as err:
                result.update(functional=False, error=type(err).__name__)
    return result


if __name__ == '__main__':
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('output', type=Path)
    p.add_argument('--execute', action='store_true', help='Run generated code on an isolated test host')
    args = p.parse_args()
    for folder in sorted(args.output.glob('[0-9][0-9]-*')):
        if not (folder/'info.json').exists():
            print(json.dumps({'folder':folder.name, 'error':'no handoff'}))
        elif args.execute:
            print(json.dumps(evaluate(folder)))
        else:
            print(folder.name, 'not executed')
