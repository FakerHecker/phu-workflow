---
name: phu-ui-ux
description: Design a usable screen or product journey with layout, type, color, interaction, responsive and accessibility checks.
disable-model-invocation: true
---

# Start with the task, not a template

Follow the brief, product conventions and host permissions. For a small change reuse the neighboring screens. For a new experience define who is using it, on what device, what they need to decide and what must remain visible after the action. If supplied, study the reference before choosing patterns. Do not copy unrelated branding or invent assets.

## Pick a structure

| User goal | First view and action | Stress case |
| --- | --- | --- |
| Track items or habits | Current list, inline add, status filter and meaningful empty state | Two similar names, long title, reload while filtered |
| Compare activity | Question, time range and units above a trend or sorted bars; provide values as text | Zero versus missing data, fewer points than expected |
| Browse products | Search and relevant facets near the results; show the attribute that drives the decision | No matches, unavailable item, back preserves filters |
| Create or edit | Content first, labeled inputs, local validation, explicit save status | Save failure keeps the draft; keyboard focus reaches the error |
| Schedule | Current date and timezone, available choices, confirmation with a way back | Already taken slot, changed day, retry |
| Explain a service | Specific benefit, real example, next action; omit unsupported social proof | Missing artwork, long translation, narrow viewport |

An app is not a landing page. For example, open a book tracker on the shelf, not a signup hero. Preserve a deliberate product detail such as a reading position or a recent search across navigation when requested.

## Display structured data

- **Tables for 4+ comparable records**: use a semantic `<table>` with scannable columns (orders, users, logs, tasks), putting secondary details in a slide-over drawer or detail view on row click. Reserve cards for visual browsing (products, articles) or Kanban boards.
- **Card density and no card-ception**: keep list cards to 3–4 surface data points and hide the rest via progressive disclosure (drawer, modal, expandable section). Never nest bordered or shadowed boxes inside another card; group internally with whitespace, typography and subtle dividers.
- **Prune redundant labels**: omit labels for self-evident values (prices, status badges, titles, dates, emails, phone numbers). Keep a clear 3-level hierarchy (primary value > secondary info > muted metadata); never style keys and values identically.
- **Description lists for single objects**: render detailed attributes of one entity (profile, specs, order detail) with semantic `<dl>`, `<dt>` and `<dd>` grouped into logical sections.
- **Responsive intent**: keep tables as tables at desktop widths (`>= 768px`); collapse rows into compact stacked cards only on mobile (`< 768px`).

## Set the visual system

1. Establish reading order in plain text. Choose density by task: compact aligned rows for comparisons, larger targets and shorter lines for mobile entry. Define a small spacing scale, type hierarchy and reusable control sizes. Use tabular numerals for columns, fonts with the target language's glyphs and a system fallback.
2. Reuse existing semantic tokens. If starting from scratch, select a product family from [194 palettes](colors.csv) or, with permission, run `python palette.py "reading tracker"` from this guide's directory. Use a short English product term. Inspect only the relevant rows. Choose background/foreground, primary/on-primary and accent/on-accent as pairs. Adapt to content and brand; do not import a palette blindly.
3. Use icons with labels or accessible names. Distinguish selection and errors without relying only on hue. Provide visible keyboard focus, usable hit areas, text contrast of at least 4.5:1 for normal text and 3:1 for large text. Check actual rendered states, including hover and disabled affordances. Do not depend on motion; honor reduced motion.
4. Apply [anti-slop](../phu-antislop/SKILL.md) during implementation. Cover first use, loading, success, empty, failure and retry where relevant. Prevent double submission while pending. Keep content stable, reachable and scrollable.

## Check before handoff

At phone and desktop widths, try the primary action by keyboard and pointer. Test a long localized label, zoom, the smallest data set and the breakpoint where layout changes. Check focus after dialogs and error recovery. Compare to the supplied reference when present. Record actual sizes, steps and failures. If a browser isn't permitted or available, identify the remaining visual checks.

For deeper work, open only the matching specialist in the installed phu-workflow catalog: reference matching, interaction, motion, stress, responsive or accessibility. If a trusted UI/UX Pro Max installation is already enabled, its targeted typography, chart or stack search can supplement these choices. Skip external tools otherwise.

Palette source: [UI/UX Pro Max](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill), [MIT notice](LICENSE-ui-ux-pro-max). No font, icon or remote service is required.
