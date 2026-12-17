---
name: phu-real-test
description: Verify behavior through the actual entry point.
disable-model-invocation: true
---

# Verify behavior through the actual entry point

Use disposable fixtures in an authorized sandbox. State the expected state first. Exercise the CLI, API or screen, then read the result independently after reopening. Try one rejected input and prove state did not change. Record environment, steps, expected and observed outcomes. Label simulations.

Before reporting an unknown, try an authorized local alternative: synthetic edge data, a temporary service, emulator or an isolated second session. Test one failure and recovery without risking real data. A stub proves only its simulated boundary. No extra accounts, downloads, destructive actions or paid calls without permission.

For shared local state, open two sessions before writing. Save distinct records in each, then reopen. Require both records or an explicit recoverable conflict. Silent data loss blocks acceptance.

Check exit status, executed assertions and the resulting state. A printed PASS, zero tests, skipped checks or a build alone are not behavior evidence. If blocked, record the exact limit and continue independent checks. Fix reproduced defects within the retry budget and repeat affected checks after the last edit.

Respect repository rules. Report evidence and unknowns. Never assume permission for Git publication, data changes or delegation.
