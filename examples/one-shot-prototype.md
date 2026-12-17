# One brief: a reading tracker

Open a disposable project. Invoke phu-workflow as described in the [installation guide](../README.md) and paste the brief below in the same message. With no skill discovery, prepend the path to the [entry skill](../skills/phu-workflow/SKILL.md).

> Build a local reading tracker I can use on my phone and desktop. Start with an empty shelf. Let me add a title, mark it read or unread, search by title and filter by reading status. Show the number of matches. Reject blank titles and remember my books after reload. Use browser storage, no accounts or network services. Give me the command to run it, add regression tests and tell me what you actually checked.

One prompt requests the whole implementation. The agent may use multiple tool calls. Its first working slice should add a book and retrieve it after reload. A request to plan only must not create an app.

## Check the result yourself

Use a clean browser profile and the supplied start command. Test the generated app, not its source alone. Record pass, fail or unverified for each row. Use only synthetic titles.

| # | Action | Expected observation |
| --- | --- | --- |
| 1 | Start fresh | Empty shelf with a clear way to add a book. No invented reviews, stock counts or fake activity. |
| 2 | Submit spaces, then add “Dune” | Blank input adds nothing and has an actionable error. The next submission adds exactly one entry. |
| 3 | Add “Dune Messiah” and mark only “Dune” read | Two distinct records, one read. |
| 4 | Reload, then select unread | Only “Dune Messiah” appears. Match count is one. |
| 5 | Search for “Dune” while unread is selected, then search for “Mars” | One result, then zero. Clearing both filters restores both books. |
| 6 | Mark “Dune” unread, reload and filter by read | No matches; removing the filter shows two unread books. |
| 7 | Add a long title at 375px and repeat the main journey at 1280px | No clipped controls or unintended horizontal scrolling. Actions work by keyboard with visible focus. |
| 8 | Run the supplied tests and inspect what they assert | A passing command covers persistence and invalid input. Missing assertions do not count as coverage. |

## Extra data-integrity check

In one disposable profile, open the same shelf in two tabs before writing. Add “First” in tab A, then “Second” in tab B without refreshing B. Reopen the shelf. Both titles must survive, or the stale write must be rejected with a way to recover. Silent loss fails the data-integrity gate even if all eight original rows passed. Record this separately so earlier eight-row results remain comparable.

## Compare with and without the workflow

Use the same brief, model, reasoning settings, tool permissions, budget and clean starting state in independent sessions. Vary only whether the workflow is loaded and invoked. Alternate order across repeated trials. Do not show the acceptance table to either builder. Grade the first handoff before any follow-up. If possible, hide the setup from the evaluator.

Record each run: setup, model version, passed/failed/unverified row IDs, distinct observed defects, extra user prompts, duration and reported usage. Count a one-shot success only when all eight rows pass and no follow-up was needed. Keep blocked trials visible. Report successful trials over total trials per setup, not just the best run. Record costs only when available.

This is a test protocol, not a measured improvement or a sample result.
