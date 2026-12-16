import re
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


class PackageTest(unittest.TestCase):
    def run_cli(self, dest, *args):
        return subprocess.run([sys.executable, str(ROOT / "install.py"), str(dest), *args],
                              capture_output=True, text=True)

    def check_links(self, root):
        for path in root.rglob("*.md"):
            for link in re.findall(r"\]\(([^)]+)\)", path.read_text(encoding="utf-8")):
                if not link.startswith("https://"):
                    self.assertTrue((path.parent / link).is_file(), (path, link))

    def test_source(self):
        self.check_links(ROOT)
        self.assertEqual(len(list(ROOT.glob("skills/*/SKILL.md"))), 39)

    def test_profiles(self):
        with tempfile.TemporaryDirectory() as tmp:
            for profile, count in [("core", 14), ("frontend", 29), ("project", 24), ("full", 39)]:
                dest = Path(tmp) / ("skills " + profile)
                result = self.run_cli(dest, "--profile", profile)
                self.assertEqual(result.returncode, 0, result.stderr)
                self.assertEqual(len(list(dest.glob("*/SKILL.md"))), count)
                self.assertTrue((dest / "phu-workflow/LICENSE").exists())
                entry = Path("phu-workflow/SKILL.md")
                self.assertEqual((dest / entry).read_bytes(), (ROOT / "skills" / entry).read_bytes())
                self.check_links(dest)
                for path in dest.glob("*/SKILL.md"):
                    doc = path.read_text(encoding="utf-8")
                    self.assertTrue(doc.startswith("---\nname: " + path.parent.name + "\ndescription: "))
                    self.assertIn("\n---\n", doc)

    def test_project_hosts(self):
        for host, folder in [('codex', '.agents'), ('claude', '.claude'), ('antigravity', '.agents'),
                             ('pi', '.pi'), ('portable', 'agent-guides')]:
            with self.subTest(host=host), tempfile.TemporaryDirectory() as tmp:
                project = Path(tmp) / 'sample app'
                result = self.run_cli(project, '--host', host, '--profile', 'core')
                self.assertEqual(result.returncode, 0, result.stderr)
                entry = project / folder / 'skills/phu-workflow/SKILL.md'
                self.assertTrue(entry.is_file())
                self.assertFalse(list(project.rglob('*.ts')))
                self.check_links(project)

    def test_pi_opt_in(self):
        with tempfile.TemporaryDirectory() as tmp:
            project = Path(tmp) / 'sample app'
            args = ('--host', 'pi', '--with-pi', '--profile', 'core')
            self.assertEqual(self.run_cli(project, *args, '--dry-run').returncode, 0)
            self.assertFalse(project.exists())
            result = self.run_cli(project, *args)
            self.assertEqual(result.returncode, 0, result.stderr)
            for name in ('index.ts', 'gate.ts'):
                path = project / '.pi/extensions/phu-workflow' / name
                self.assertEqual(path.read_bytes(), (ROOT / 'pi' / name).read_bytes())
            self.assertTrue((project / '.pi/skills/phu-workflow/SKILL.md').is_file())

    def test_pi_collision_precedes_skill_writes(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            self.assertNotEqual(self.run_cli(root, '--host', 'claude', '--with-pi').returncode, 0)
            self.assertNotEqual(self.run_cli(root, '--with-pi').returncode, 0)
            self.assertFalse(list(root.iterdir()))
            extensions = root / 'extensions'
            extensions.mkdir()
            for item in ('workflow.ts', 'phu-workflow'):
                (extensions / item).write_text('existing')
                self.assertNotEqual(self.run_cli(root / 'skills', '--with-pi').returncode, 0)
                self.assertFalse((root / 'skills').exists())
                self.assertEqual((extensions / item).read_text(), 'existing')
                (extensions / item).unlink()

    def test_preview_and_existing_skill(self):
        with tempfile.TemporaryDirectory() as tmp:
            dest = Path(tmp) / "skills"
            self.assertEqual(self.run_cli(dest, "--dry-run").returncode, 0)
            self.assertFalse(dest.exists())
            existing = dest / "phu-workflow"
            existing.mkdir(parents=True)
            sentinel = existing / "SKILL.md"
            sentinel.write_text("user")
            self.assertNotEqual(self.run_cli(dest).returncode, 0)
            self.assertEqual(sentinel.read_text(), "user")
            self.assertEqual(list(dest.iterdir()), [existing])
