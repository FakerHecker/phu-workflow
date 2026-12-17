---
name: phu-prototype
description: Build a runnable product from one brief and verify the user journey.
disable-model-invocation: true
---

Follow host, risk and retry rules. Plans/reviews authorize no edits. Ask together only about consequential gaps. Continue authorized work; never spend, deploy, migrate, delegate or use production without permission. Sensitive changes require authorized independent review.

Map the user's goal to observable acceptance criteria and lasting user value. Reuse the stack. Run one real action end to end before expanding, then complete the brief with regression tests. No fake integrations, claims or controls. Label synthetic fixtures.

For Standard local apps this checklist replaces extra guide reads. Consult [UX](../phu-ui-ux/SKILL.md) for design systems or reference matching, [polish](../phu-antislop/SKILL.md) for visual audits, [backend](../phu-backend/SKILL.md) for services/shared writes. Strict still requires [real-test](../phu-real-test/SKILL.md) and [production gaps](../phu-production-gaps/SKILL.md).

- Put the main action first. Match supplied designs; use purposeful grouping, consistent spacing/type, labeled touch targets, visible focus, non-color cues and reduced motion. Check contrast (normal 4.5:1, large 3:1), empty/loading/error states and duplicate submission.
- Start clean via documented commands. Batch real control checks. Verify effects independently, not toasts. Reject invalid input without state changes, recover and reopen persisted data. For shared storage open multiple tabs or sessions before writes; save different records, reopen and require both or a recoverable conflict. Silent loss blocks acceptance.
- Inspect UI before and after polish at narrow, wide and requested breakpoints. Exercise keyboard and accessibility, pointer, zoom, long localized text and overflow. Native: authorized disposable emulator, rotation, larger text, restart and stale items. Fix reproduced failures within budget; repeat affected checks after final edits.
- Verify test exit and executed assertions; skips and empty suites never pass. Try authorized local alternatives before declaring blockers. Report prerequisites, start/test commands, concise expected vs observed results by requirement, sizes, simulations, failures and unverified checks. Separate visual from interaction evidence.
