# phu-workflow

[Tiếng Việt](README.vi.md) · [Skill catalog](skills/phu-workflow/catalog.md) · [MIT license](LICENSE)

**Give your coding agent one brief for a working prototype.** phu-workflow helps it decide what to build first, connect the interface to real behavior and check the result before handoff.

> Use phu-workflow to build a local reading tracker. Let me add books, mark them read, search and filter them on my phone or desktop. Reject blank titles. Keep my books after reload. Run it and tell me what you verified.

The first milestone is a book you can add and find again after reload. Then the agent completes the remaining actions, tries invalid input and checks the final app. A success toast alone doesn't prove a save. [Try the full brief and eight acceptance checks](examples/one-shot-prototype.md).

“One brief” means one user request, not one model call or guaranteed success. The agent may need an important decision, permission or a missing tool. It should tell you which parts work, which are simulated and which it couldn't check.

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

[Run the 30-case comparison](docs/benchmark.md) with your own model. The default is a dry run. Live trials use paid inference and run generated code; use a disposable environment. A model finishing a turn is not a passing result.

[Compare the same prototype brief with and without the workflow](examples/one-shot-prototype.md). The current version has no measured error reduction yet.

Earlier Pi tests found that loading only the entry skill cost less than loading the full package. Both setups cost more than running Pi without skills. These small tests predate the current version.

<details>
<summary>Historical results, test cases, and cost estimates</summary>

These measurements predate the Lite/Standard/Strict tiers and direct guide links. The current version has not been benchmarked.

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
