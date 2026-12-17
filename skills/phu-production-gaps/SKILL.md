---
name: phu-production-gaps
description: Check high-risk changes before editing and at handoff.
disable-model-invocation: true
---

# Check high-risk changes before editing and at handoff

Name the owner, invariant and irreversible action. Trace denied access, duplicates, concurrent writes, partial failure and recovery. For each applicable risk specify a guard and an observable test in an isolated environment. Block deployment on unverified data loss or access risks. Repeat against the final diff.

Respect repository rules. Report evidence and unknowns. Never assume permission for Git publication, data changes or delegation.
