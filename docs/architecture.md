# Package layout

- [Entry skill](../skills/phu-workflow/SKILL.md): request mode, risk, verification and handoff. Installed in all profiles.
- [Catalog](../skills/phu-workflow/catalog.md): profile boundaries and relative links to 38 independent task guides. The installer reads section headings and bullet names; keep them synchronized with directory names.
- [Installer](../install.py): Python 3.9+ standard library. Reads the selected files before installation, checks destination collisions, then creates new directories and files exclusively. No downloads, global hooks or settings changes. A filesystem error during writing may leave a partial install.
- [Tests](../tests/test_install.py): real CLI invocations in temporary directories. Run from the checkout with `python -B -m unittest discover -s tests -v`.

The host loads skills. Invoke phu-workflow for the combined policy; a standalone guide does not activate that policy. Models, review permissions and runtime enforcement remain with the host. No retry daemon or model router is installed. For a host without skill discovery, point it at the entry file. Keep the relative paths intact. Host presets only choose folders; they never edit AGENTS.md, CLAUDE.md or global settings.

## Optional Pi runtime

`--with-pi` installs [index.ts](../pi/index.ts), [gate.ts](../pi/gate.ts) and the license under `extensions/phu-workflow` beside the Pi skills directory. Requires a Pi version supporting the lifecycle hooks used here (tested with 1.10.0). Restart Pi and run `/workflow status`. Do not combine project and user copies. To try without installing, run `pi --skill ./skills -e ./pi/index.ts` from a trusted checkout without another workflow extension.

- `/workflow auto` (default) tracks edits, skips reminders for recognized simple questions, and requests evidence for changed paths. Low/Medium can continue for a recognized failing test. High also accepts explicit repair requests for reproduced defects. Tiny is handled as Low by the extension.
- `/workflow autopilot` can also request missing verification. `warn` prompts without retries, `manual` leaves checks to the caller, `off` disables tracking. Set `PI_WORKFLOW=off` before launching to skip registration entirely.
- `/workflow stop` requests interruption, not rollback. `/workflow resume` explicitly resumes an unfinished checkpoint on the same session branch, directory and model. Pi session history is retained according to host settings. Checkpoints store risk, counters, gaps and hashes, not command text.
- Automatic continuation requires trusted project, unchanged model, empty queue and recent positive five-hour quota (Codex headers or a trusted host's `quota:five-hour` event). Unknown quota pauses automation, not normal agent work. At most one extra round for Low, two otherwise. Stop after two failed tests. These are not total model-call or spending limits.
- `workflow_check` records evidence, not proof of correctness. Report external changes with `changedPath` and elevate missed risks via `highRisk`. High requires independent review after the last edit. A trusted review integration emits `workflow:review-start` with a review ID, then `workflow:review-verdict` with `{id, ok: true}` only after an authorized reviewer passes the final diff. Without that integration the automated review stays pending. No reviewer model or credentials are bundled.

Additional tests: `node --test tests/gate.test.mjs` (Node 24+) and `python -B tests/pi_smoke.py` (Pi, Node and Python). The latter runs the installed extension in temporary Pi homes with scripted loopback model responses, not paid inference.

## Update and removal

Keep the install output. For updates, install into a fresh directory, review the differences and switch the host to the new directory. For removal, move only the listed directories out of the host's discovery path after backing up local edits. Restart the session. No background service needs removal.
