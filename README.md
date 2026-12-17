# phu-workflow

[Tiếng Việt](README.vi.md) · [Skill catalog](skills/phu-workflow/catalog.md) · [MIT license](LICENSE)

**Give your coding agent one brief for a working prototype.** phu-workflow helps it decide what to build first, connect the interface to real behavior and check the result before handoff.

> Use phu-workflow to build a local reading tracker. Let me add books, mark them read, search and filter them on my phone or desktop. Reject blank titles. Keep my books after reload. Run it and tell me what you verified.

The first milestone is a book you can add and find again after reload. Then the agent completes the remaining actions, tries invalid input and checks the final app. A success toast alone doesn't prove a save. [Try the full brief and eight acceptance checks](examples/one-shot-prototype.md).

> **Real-world A/B check (same reading tracker brief, clean Pi, `gpt-6.3-astra`):** Both runs passed 4/4 of their own tests, but an independent two-tab concurrent write probe exposed **silent data loss** without the workflow (`["Book B"]`, losing `Book A`). With `phu-workflow`, the agent opened only `phu-prototype`, prevented the lost write (`["Book B", "Book A"]` via per-book keys + `storage` sync), added CSP and keyboard focus handling, and explicitly marked visual browser checks as unverified — for **+$0.038** (~$0.203 vs ~$0.165, `n=1`). See details in **Benchmark** below.

“One brief” means one user request, not one model call or guaranteed success. The agent may need an important decision, permission or a missing tool. It should tell you which parts work, which are simulated and which it couldn't check.

## Why teams use phu-workflow

- **Catches real product bugs, not just happy-path tests:** Guides push agents to test reload persistence, multi-tab overwrites, invalid inputs, error recovery and accessibility instead of stopping at green unit tests.
- **Honest handoffs by default:** Before reporting, the agent tabulates every requirement against actual command or test evidence. Anything it couldn't run (such as a real browser or an independent reviewer) is marked **unverified** or **pending**, never silently passed.
- **Risk-proportional rigor:** Simple questions stay fast; cosmetic edits stay `Lite`; money, auth, permissions, migrations and ledger logic stay `Strict` even on offline fixtures.
- **Lean context, portable everywhere:** All 42 specialized guides stay hidden from automatic model invocation (`disable-model-invocation: true`) and load only when needed. Works across Codex, Claude Code, Pi, Antigravity and any Markdown-capable agent.
- **Transparent about when to skip it:** For a small, single-function Standard fix with a clear spec, running your agent without the skill is cheaper with the same pass rate. Use `phu-workflow` where structure pays off: prototypes, multi-step UI/state flows and high-risk changes.

## What's included

- [Prototype](skills/phu-prototype/SKILL.md): identify the user's goal and build a working path before adding screens.
- [UI/UX](skills/phu-ui-ux/SKILL.md): choose a layout, type hierarchy and color pairs. Search 194 UI/UX Pro Max palettes offline with `python skills/phu-ui-ux/palette.py "reading tracker"`.
- [Anti-slop](skills/phu-antislop/SKILL.md): catch invented claims, decorative clutter and controls that don't do what they promise. Labeled sample data is fine.
- [Backend](skills/phu-backend/SKILL.md): check validation, persistence, failure and retries when the task needs them.

These four guides come with every profile. No separate design package, API key or Pi extension is needed for them. You still need a coding agent and its model. The workflow also handles bug fixes, feature work and read-only reviews.

## Try it without installing

Clone this repository or extract the ZIP. If your agent can read the folder, give it the path to [the entry skill](skills/phu-workflow/SKILL.md) along with your task:

> Follow `<path-to-phu-workflow>/skills/phu-workflow/SKILL.md`. Build a local reading tracker with search, read status and persistence after reload. Run it and report any unverified behavior.

Keep the skill folders together so the agent can follow links to individual guides.

## Install in a project

From the phu-workflow folder, run **one** command with Python 3.9 or later. Replace `PROJECT` with the path to the project where you want to use the skills. Add `--dry-run` to preview the destination.

| Agent | Install | Start a new session and try |
| --- | --- | --- |
| Codex | `python install.py PROJECT --host codex` | `$phu-workflow Fix removal of the first cart item.` |
| Claude Code | `python install.py PROJECT --host claude` | `/phu-workflow Review this branch against main.` |
| Pi | `python install.py PROJECT --host pi` | `/skill:phu-workflow Add a status filter to orders.` |
| Antigravity | `python install.py PROJECT --host antigravity` | `Use phu-workflow to plan the checkout page.` |
| Other agents | `python install.py PROJECT --host portable` | `Follow agent-guides/skills/phu-workflow/SKILL.md to review this branch.` |

Codex and Antigravity share `.agents/skills`, so install only once if you use both. Claude Code uses `.claude/skills` and Pi uses `.pi/skills`. For a custom directory, use `python install.py PROJECT/path/to/skills` without `--host`. The installer refuses to overwrite existing skills and leaves project rules alone.

Invoke phu-workflow explicitly. The 42 guides are hidden from automatic model invocation; the entry skill links to them when needed, and you can still call one by name. For a small Standard fix, such as one function with a clear spec, run the agent without the skill: in our tests it cost more without improving results.

The default install includes the entry skill and all 42 guides. For a smaller install, append `--profile core` (17 guides), `--profile frontend` (core plus 15 UI guides), or `--profile project` (core plus 10 project guides).

### Optional Pi extension

Not recommended by default: in our Pi comparisons the extension added cost without measurably better results. If you want Pi to track verification during a session anyway, add `--with-pi` to the Pi command **on the first install**. For a user-wide installation instead, run `python install.py ~/.pi/agent/skills --with-pi`.

Review the [extension code](pi/index.ts) before enabling it. Load only one extension that registers `/workflow`. In a new session, run `/workflow status`. See [runtime limits, updates, and removal](docs/architecture.md).

## What the agent checks

Questions get a direct answer. Planning and review requests stay read-only. For edits, the agent uses the highest risk it finds in the request or affected files. Each level includes the checks above it.

| Risk | Example | What to verify |
| --- | --- | --- |
| Lite | Correct a typo, update installation instructions | Inspect the final diff against the request. Run the documented command if there is one. |
| Standard | Fix the cart | Add regression coverage and match the result to the request. |
| Strict | Prevent duplicate refunds | Try the normal path and an edge case through the app. Confirm a retry changes the balance only once. Request independent review of the final diff. |

For a new app, start it as a user would. Check the main action, a failure and recovery, and reopen saved state. Try safe fixtures before marking a check unverified. This extra depth does not lower the risk tier or give the agent new permissions. Skip unrelated guides: a local preference alone doesn't need the backend guide.

After another edit, the agent must repeat the relevant checks. It should only retry a fix when it has observed a failure and has a new explanation to test. The limit is one extra repair for Lite changes and two for Standard or Strict.

Your host controls tool access and model selection. If independent review isn't authorized or available, the agent must mark it **pending**. The Pi extension doesn't launch reviewers or grant permissions.

## Use a single guide

For a narrower task, invoke a guide by name. These Pi examples work with the core profile. A standalone guide only applies the workflow rules it explicitly references.

- `/skill:phu-diagnose Why does refreshing the page empty the cart?`
- `/skill:phu-review Compare this branch with main. Don't edit files.`
- `/skill:phu-real-test Try removing the first and last items in a browser.`

[Browse all guides](skills/phu-workflow/catalog.md) · [Read the workflow rules](skills/phu-workflow/SKILL.md) · [Inspect the installer](install.py)

## Benchmark

### Controlled A/B: Reading Tracker prototype (current v2)

Same prompt ([one-shot prototype brief](examples/one-shot-prototype.md)) run once per arm in a completely clean Pi environment (`--offline --no-extensions --no-skills --no-mcp --no-context-files --no-themes --no-prompt-templates --no-session`, `PI_WORKFLOW=off`) using `openai-codex/gpt-6.3-astra` (`thinking: low`):

| Metric | Clean Pi (no skill) | Clean Pi + `phu-workflow` |
|---|---:|---:|
| Elapsed time / Turns / Tool calls | 74.7s / 5 / 4 | 87.2s / 6 / 6 |
| Total tokens / Estimated USD | 22,930 / $0.1650 | 36,596 / $0.2028 (+$0.038) |
| Sub-guides opened | None | `phu-prototype` only |
| Self-written regression tests (`node --test`) | 4/4 passed | 4/4 passed |
| **Independent 2-tab concurrent write probe** | **FAIL** — `["Book B"]` (`Book A` lost) | **PASS** — `["Book B", "Book A"]` |
| Additional product quality | Single-array overwrite, no `storage` sync, no CSP, no `:focus-visible`, silent blank-submit | Per-book keys + `window.onstorage`, CSP, `:focus-visible`, focus retention on toggle, preserves input on save error, `Requirement \| Result` table flagging unverified UI |

*Scope note:* Single-run controlled comparison (`n=1`); real browser visual checks were not run on either output. This demonstrates how the workflow prevents realistic failure modes for a small marginal cost, not a statistical guarantee across all tasks.

### Earlier & larger-scale evaluations

- **Partial 30-case comparison (`openai-codex/gpt-6.1-terra`, medium):** Across 23 matched handoffs, the v2 routing cut estimated cost by **~10%** versus the previous workflow version and reduced redundant re-reads of the injected entry skill from **8 to 0**, while passing 16/16 automated fixture checks and flagging pending independent review on all 3 sensitive cases. The two-tab data-loss check added after this checkpoint directly led to the passing result above. [Read the full checkpoint](docs/terra-checkpoint.md).
- **Personal finance app pilot (original Pi setup):** Scored **92/100** under blind independent grading (19/20 UI/UX, 5/5 accessibility & handoff, 11/11 Node tests). [Read the pilot report](docs/pilot.md).
- **Run your own comparison:** [30-case benchmark protocol](docs/benchmark.md) (defaults to dry run; live runs use paid inference and execute generated code in a disposable environment).

<details>
<summary>Historical Pi cost comparisons (pre-v2)</summary>

These earlier measurements predate the current v2 routing, hidden sub-guides (`disable-model-invocation: true`) and direct guide links. They show why we keep sub-guides hidden and recommend skipping the workflow for tiny single-function fixes.

### Does loading only the entry skill save money?

Across two Node.js tasks, loading only the entry skill cut **first-turn input tokens by 51.9%** and **total estimated cost by 14.8%** versus loading the full package. It still cost **1.99×** as much as Pi without skills and did not reduce elapsed time.

| Pi setup | Mean first-turn input tokens | Total seconds | Total estimated USD | CLI checks passed |
|---|---:|---:|---:|---:|
| No skills | 1,365 | 58.24 | 0.105550 | 12/12 |
| Full package | 4,262 | 92.92 | 0.246781 | 12/12 |
| Entry only | 2,048 | 93.72 | 0.210221 | 12/12 |

Each setup ran each task once in a fresh Pi session with `openai-codex/gpt-6.3-astra` (medium), identical requests and permissions, and no extensions or personal rules. An external CLI grader ran six cursor pagination checks (including a deleted cursor row) and six schedule gap checks (including overlapping events). Both entry-only runs still read `phu-tdd` and `phu-real-test`. This small sample does not measure handoff costs.

### Three small tasks: no skills vs full package

**Both setups passed 3/3 technical checks.** Estimated cost per technical pass was $0.0348 for Pi without skills and $0.0993 for phu-workflow (**2.85×**). This does not measure cost per task ready for handoff.

| Task | Pi without skills (s / USD) | phu-workflow (s / USD) |
|---|---:|---:|
| Fix duplicate refunds | 28.69 / 0.045918 | 44.66 / 0.124898 |
| Add an order filter | 25.05 / 0.037305 | 39.75 / 0.108517 |
| Review a cart patch | 11.59 / 0.021256 | 17.88 / 0.064614 |
| **Total** | **65.33 / 0.104479** | **102.29 / 0.298029** |

Six fresh Pi sessions used `openai-codex/gpt-6.3-astra` (medium), one run per setup per task with identical synthetic inputs, requests and permissions. Extensions and personal rules were disabled. Only the workflow arm loaded the full package and invoked the entry skill. Time includes Pi startup. USD figures are Pi usage estimates, not invoices, and exclude grading and documentation review.

Separate Node checks covered refund retries in memory and after JSON reload, filter order and empty results. Both reviews located two regressions at `cart.js:3`: failing to remove the first item and deleting the last item for a missing ID. The automatic review check only verified that the patch was unchanged. An AI grader checked the findings separately.

Scores reflect task behavior only. Neither setup could delegate. phu-workflow flagged the refund fix as **pending independent review**. A single run per task cannot establish long-term costs or results on larger projects.

</details>

## Credits

The package includes palette data from UI/UX Pro Max and selected guidance adapted from Anti-slop. Both have their own MIT notices. [Sources, credits and scope](THIRD-PARTY-NOTICES.md).
