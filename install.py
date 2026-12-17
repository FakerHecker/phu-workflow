"""Install a selected set of skills into an explicit directory. Never replace files."""
import argparse
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent
ENTRY = "phu-workflow"
RESOURCES = {
    "phu-ui-ux": ("colors.csv", "palette.py", "LICENSE-ui-ux-pro-max"),
    "phu-antislop": ("LICENSE-antislop",),
}
HOSTS = {"codex": ".agents", "claude": ".claude", "antigravity": ".agents",
         "pi": ".pi", "portable": "agent-guides"}


def bundle(profile):
    source = ROOT / "skills"
    files = {ENTRY + "/SKILL.md": (source / ENTRY / "SKILL.md").read_bytes(),
             ENTRY + "/LICENSE": (ROOT / "LICENSE").read_bytes()}
    intro, *sections = (source / ENTRY / "catalog.md").read_text(encoding="utf-8").split("\n## ")
    selected = [intro]
    for section in sections:
        group = section.splitlines()[0]
        if group != "core" and profile not in ("full", group):
            continue
        selected.append(section)
        for name in re.findall(r"^- \[(phu-[a-z-]+)\]", section, re.M):
            for filename in ("SKILL.md", *RESOURCES.get(name, ())):
                path = f"{name}/{filename}"
                files[path] = (source / path).read_bytes()
    files[ENTRY + "/catalog.md"] = "\n## ".join(selected).encode()
    return files


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("directory", type=Path, help="Skills directory, or project root with --host")
    parser.add_argument("--host", choices=HOSTS, help="Use the host's project-local skills layout")
    parser.add_argument("--with-pi", action="store_true", help="Also install Pi code beside the skills directory")
    parser.add_argument("--profile", choices=["core", "frontend", "project", "full"], default="full")
    parser.add_argument("--dry-run", action="store_true")
    args = parser.parse_args()
    files = bundle(args.profile)
    target = args.directory.expanduser().resolve()
    if args.host:
        base = target / HOSTS[args.host]
        target = base / "skills"
        if base.resolve() != base or target.resolve() != target:
            parser.error("Linked project directories require an explicit skills destination")
    names = sorted({p.split("/")[0] for p in files})
    paths = [target / name for name in names]
    if args.with_pi:
        if args.host not in (None, "pi") or target.name != "skills":
            parser.error("--with-pi requires --host pi or a Pi skills directory named skills")
        extensions = target.parent / "extensions"
        if extensions.resolve() != extensions:
            parser.error("Refusing a linked extensions directory")
        extension = extensions / ENTRY
        paths.extend([extension, extensions / 'workflow', extensions / 'workflow.ts', extensions / 'workflow.js'])
        pi_files = {name: (ROOT / 'pi' / name).read_bytes() for name in ('index.ts', 'gate.ts')}
        pi_files['LICENSE'] = (ROOT / 'LICENSE').read_bytes()
    for path in paths:
        if path.exists() or path.is_symlink():
            parser.error(f"Refusing to overwrite {path}")
    if not args.dry_run:
        target.mkdir(parents=True, exist_ok=True)
        for name in names:
            (target / name).mkdir()
        for relative, content in files.items():
            with (target / relative).open("xb") as out:
                out.write(content)
        if args.with_pi:
            extension.mkdir(parents=True)
            for name, content in pi_files.items():
                with (extension / name).open('xb') as out:
                    out.write(content)
    print("Preview" if args.dry_run else "Installed", len(names), "skills:", target)
    if args.with_pi:
        print("Pi extension:", extension)
    if args.host == 'portable':
        print("Ask your agent to read and follow:", target / ENTRY / 'SKILL.md')
    print("\n".join(names))


if __name__ == "__main__":
    main()
