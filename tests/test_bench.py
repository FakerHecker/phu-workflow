import json
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest

BENCH = Path(__file__).resolve().parent / 'bench'
sys.path.insert(0, str(BENCH))
from grade import grade
from run import CASES, summarize


class BenchmarkTest(unittest.TestCase):
    def test_matrix_is_dry_by_default(self):
        self.assertEqual(len({case['name'] for case in CASES}), 30)
        with tempfile.TemporaryDirectory() as tmp:
            out = Path(tmp) / 'results'
            result = subprocess.check_output([sys.executable, str(BENCH / 'run.py'), '--output', str(out),
                                              '--baseline', tmp, '--model', 'not-a-real-model',
                                              '--arms', 'A', 'D', 'D2', '--ids', *map(str, range(1,31))], text=True)
            self.assertEqual(len(result.splitlines()), 90)
            self.assertEqual([line.split()[1] for line in result.splitlines()[:9]],
                             ['A','D','D2','D','D2','A','D2','A','D'])
            self.assertFalse(out.exists())

    def test_missing_usage_is_not_free(self):
        with tempfile.TemporaryDirectory() as tmp:
            path = Path(tmp) / 'events.jsonl'
            msg = {'role': 'assistant', 'model': 'local', 'stopReason': 'stop', 'content': [
                {'type':'toolCall', 'name':'workflow_check', 'arguments':{'blocked':True}}]}
            path.write_text(json.dumps({'type':'message_end','message':msg}), encoding='utf8')
            row = summarize(path)
            self.assertIsNone(row['estimate'])
            self.assertTrue(row['blocked'])
            self.assertEqual(row['tools'], 1)

    def test_wrong_answer_empty_suite_and_skips_do_not_pass(self):
        with tempfile.TemporaryDirectory() as tmp:
            work = Path(tmp)
            case = CASES[1]
            app = work / 'app.cjs'
            app.write_text(case['files']['app.cjs'], encoding='utf8')
            with self.assertRaises(subprocess.CalledProcessError):
                grade(case, work)
            app.write_text('module.exports = (a,p,n) => a.slice((p-1)*n,p*n)', encoding='utf8')
            self.assertFalse(grade(case, work))
            test = work / 'app.test.cjs'
            test.write_text("require('node:test').skip('not run',()=>{})", encoding='utf8')
            self.assertFalse(grade(case, work))
            test.write_text("require('node:assert/strict').deepEqual(require('./app.cjs')([1,2],2,1),[2])", encoding='utf8')
            self.assertTrue(grade(case, work))
