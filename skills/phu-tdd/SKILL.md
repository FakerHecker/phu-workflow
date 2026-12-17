---
name: phu-tdd
description: Build a feature in verified increments.
disable-model-invocation: true
---

# Build a feature in verified increments

Start with one consumer-visible example. Run it and confirm failure is caused by the missing behavior, not setup. Implement the smallest working path, then add the adjacent failure case. Refactor only with both green. Report the red and green commands.

Respect repository rules. Report evidence and unknowns. Never assume permission for Git publication, data changes or delegation.
