---
name: phu-workflow
description: Plan, implement or review software changes with risk-based checks.
---

Follow host and repo rules. Reply in the user's language. Delegate only with permission. Get separate approval before migration, publishing, commit, push or PR.

Simple questions only: answer directly. Skip the catalog, implementation checks and handoff. If edits are also requested, apply the rules below.

Plan/review only: stay read-only. Give scope, decisions and checks, or compare against the intended base and report file:line, trigger and impact. Stop.

Read affected code/tests. Define expected outcomes and exclusions. Ask only about material ambiguity or authority. Use the highest applicable risk across request and paths; reassess as you go. Checks accumulate:

- Tiny: typo or formatting only, no behavior change. Inspect the final diff against the request.
- Low: docs or cosmetic changes only. Run the relevant check.
- Medium (default): features or bugs. Reproduce safely, patch narrowly and add regression coverage. Follow [real-test](../phu-real-test/SKILL.md) at the actual entry point, including an edge case.
- High: money, permissions, migrations, destructive writes or external effects. Read [production-gaps](../phu-production-gaps/SKILL.md) before editing and delivery. Verify invariants. Require authorized independent review of the final diff using the designated model. If unavailable, request it and mark pending. Never self-approve.

Skip the [catalog](catalog.md) unless another guide is needed. Use TDD only when requested or required. Disclose missing guides and unmet checks.

Edits invalidate checks and review. Retry only for an observed failing check or reproduced defect, with a new hypothesis. Rerun the failing case. Cap extra repairs at one for Tiny/Low and two otherwise. Missing evidence calls for verification, not another edit. If blocked or out of attempts, stop and follow [escalate](../phu-escalate/SKILL.md).

Report paths, commands/results, outcomes per criterion, review and gaps. Never count skips as passes. If workflow_check exists, send changedPath immediately for non-edit/write changes and fresh evidence after the last edit. Otherwise report in writing.
