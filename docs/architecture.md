# Package layout

- [Entry skill](../skills/phu-workflow/SKILL.md): request mode, risk, verification and handoff. Installed in all profiles.
- [Catalog](../skills/phu-workflow/catalog.md): profile boundaries and relative links to 42 task guides. The installer reads section headings and bullet names; keep them synchronized with directory names.
- [Installer](../install.py): Python 3.9+ standard library. Reads the selected files before installation, checks destination collisions, then creates new directories and files exclusively. No downloads, global hooks or settings changes. A filesystem error during writing may leave a partial install.
- [Tests](../tests/test_install.py): real CLI invocations in temporary directories. Run from the checkout with `python -B -m unittest discover -s tests -v`.

The host loads skills. Invoke phu-workflow for the combined policy; standalone guides apply only the policies they reference. Models, review permissions and runtime enforcement remain with the host. No retry daemon or model router is installed. For a host without skill discovery, point it at the entry file. Keep the relative paths intact. Host presets only choose folders; they never edit AGENTS.md, CLAUDE.md or global settings.

## From brief to verified behavior

The entry skill distinguishes questions, read-only work and implementation before opening guides. All four profiles contain the entry plus 17 core guides. Frontend adds 15 specialists, project adds 10 and full adds both. No script needs to run to choose a guide.

- [Prototype](../skills/phu-prototype/SKILL.md) maps a brief to observable outcomes and exercises one working path before expansion. It requires an entry-point check even at Standard. A demonstrably isolated synthetic demo may be Standard even in a financial domain; real or uncertain effects remain Strict. This is a guide instruction, not an extra runtime gate. The Pi keyword classifier is conservative and can still require Strict evidence for a demo; it does not verify isolation or downgrade the gate.
- A builder without review-delegation authority may complete safe authorized work and hand off the final diff and evidence. The coordinator or user must arrange the required independent review; until then Strict remains pending, not approved.
- [UI/UX](../skills/phu-ui-ux/SKILL.md) and [anti-slop](../skills/phu-antislop/SKILL.md) cover visual decisions and actual interactions. Backend-only tasks skip them. [Backend](../skills/phu-backend/SKILL.md) covers storage and API boundaries.
- The installer copies only the resources listed in `RESOURCES`, including both [upstream notices](../THIRD-PARTY-NOTICES.md). The optional [palette lookup](../skills/phu-ui-ux/palette.py) reads the CSV next to it, matches all query terms against product names and shows up to five results. Contrast ratios describe opaque color pairs only.
- [Prototype acceptance exercise](../examples/one-shot-prototype.md) separates user-visible quality from installer and runtime tests. Neither a successful installation nor scripted Pi responses measure an agent's ability to build the app.

## Optional Pi runtime

`--with-pi` installs [index.ts](../pi/index.ts), [gate.ts](../pi/gate.ts) and the license under `extensions/phu-workflow` beside the Pi skills directory. Requires a Pi version supporting the lifecycle hooks used here (tested with 1.10.0). Restart Pi and run `/workflow status`. Do not combine project and user copies. To try without installing, run `pi --skill ./skills -e ./pi/index.ts` from a trusted checkout without another workflow extension.

- `/workflow auto` (default) tracks edits, skips reminders for recognized simple questions, and requests evidence for changed paths. Lite changes get no reminder but require `check` and `scope`; Standard also requires `behavior` (real-test). Lite/Standard can continue for a recognized failing test. Strict additionally requires independent review and accepts explicit repair requests for reproduced defects. Checkpoints written with the older low/medium/high names still resume.
- `/workflow autopilot` can also request missing verification. `warn` prompts without retries, `manual` leaves checks to the caller, `off` disables tracking. Set `PI_WORKFLOW=off` before launching to skip registration entirely. Set `PHU_WORKFLOW_LANG=vi` for Vietnamese reminders and notices.
- `/workflow stop` requests interruption, not rollback. `/workflow resume` explicitly resumes an unfinished checkpoint on the same session branch, directory and model. Pi session history is retained according to host settings. Checkpoints store risk, counters, gaps and hashes, not command text.
- Automatic continuation requires trusted project, unchanged model, empty queue and recent positive five-hour quota (Codex headers or a trusted host's `quota:five-hour` event). Unknown quota pauses automation, not normal agent work. At most one extra round for Lite, two otherwise. Stop after two failed tests. These are not total model-call or spending limits.
- `workflow_check` records evidence, not proof of correctness. Report external changes with `changedPath` and elevate missed risks via `highRisk`. Strict requires independent review after the last edit. A trusted review integration emits `workflow:review-start` with a review ID, then `workflow:review-verdict` with `{id, ok: true}` only after an authorized reviewer passes the final diff. Without that integration the automated review stays pending. No reviewer model or credentials are bundled.

The Pi classifier strips one leading phu skill envelope for classification only. It does not authenticate markup or sanitize tool results. Treat external content as data, not authorization. The portable entry tells the model which guides to open; the extension selects a reminder, not a model or a forced skill load. Complex is a Standard product check, not a fourth risk tier. A Strict request still needs review.

A failed recognized Bash test takes precedence over printed PASS text. Rerun the same command. For automatic check credit a successful process also needs a recognized nonempty summary (Node, pytest, unittest or similar). Known skipped/empty runs do not count. A successful opaque script needs explicit evidence. Output parsing is heuristic: it cannot prove meaningful assertions, detect every skip, validate arbitrary shell pipelines or replace behavior checks. No automatic continuation is requested for missing evidence alone in auto mode.

[Benchmark](benchmark.md): the opt-in scripts in `tests/bench` are not installed. Run the installer and benchmark tests with Python and Node available.

Additional tests: `node --test tests/gate.test.mjs tests/routes.test.mjs` (Node 24+) and `python -B tests/pi_smoke.py` (Pi, Node and Python). The latter runs the installed extension in temporary Pi homes with scripted loopback model responses, not paid inference.

## Update and removal

Keep the install output. For updates, install into a fresh directory, review the differences and switch the host to the new directory. For removal, move only the listed directories out of the host's discovery path after backing up local edits. Restart the session. No background service needs removal.
