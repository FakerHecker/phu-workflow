---
name: phu-antislop
description: Prevent misleading content, generic layouts, fake controls and inaccessible interactions while building or reviewing UI.
disable-model-invocation: true
---

# Inspect the work as you build it

Use this for visible changes, not backend work. Preserve the approved design and user content. In review mode report findings without editing. Do not wait for another prompt to apply these checks.

## Before adding an element

- What task does it serve? If removing a header slogan, badge or frame leaves every decision intact, leave it out. Prefer one clear grouping method. A repeated row rarely needs its own border, shadow, tinted icon tile and surrounding card.
- Can you identify the product from its real content without the logo? Replace empty adjectives with specific actions, outcomes and units. Prefer “Save draft” over “Get started” on an editor. Write errors that explain how to recover.
- Where did the claim come from? Do not fabricate reviews, customers, usage counts, prices or performance claims. Label synthetic demo records; keep them separate from real data. An example email in a labeled demo is not evidence of a real customer. Do not block a prototype solely because it uses fixtures.

## While wiring the screen

For each visible control name the expected effect and check it. A success message is not the effect. Search for a unique item and then a missing one. Confirm result counts and clear the search. For export, open the output and compare a row. For save, navigate away and reopen. For links, check the actual destination. Omit decorative controls. If a requested feature cannot work, explain why instead of faking success.

Make keyboard and touch paths usable without hover. Check text wrapping, pending and error states, the smallest supported screen and the page with no records. Avoid clipping to conceal overflow. Respect zoom and reduced motion. Keep comments only where they explain a non-obvious constraint.

## Handoff

Report the specific action, observed effect and unresolved issues once alongside the workflow checks. Separate visual inspection from interaction testing. If a full Anti-slop installation is already active, honor its configured mode; do not load a second checklist or change user settings.

The grouping and functional-control checks adapt “Nested Boxes” and “Placebo Controls” from [Anti-slop](https://github.com/miqdadbadjuber/anti-slop) under its [MIT notice](LICENSE-antislop).
