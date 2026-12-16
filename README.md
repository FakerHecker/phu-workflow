# phu-workflow

**English** · [Tiếng Việt](README.vi.md) · [MIT](LICENSE)

**Help your coding agent understand the request, write code and verify the result before handoff.**

```text
Understand      →  Build          →  Verify
Clarify            Implement         Try the real user path
Plan               Fix bugs          Get independent review
Assess risk        Add tests         Report evidence
```

## Why phu-workflow?

Should a CSS fix cost as much to verify as a duplicate refund? For CSS, inspect the affected screen. For refunds, retry after a dropped connection and confirm the balance changed only once.

phu-workflow tells the agent to read only relevant guides, scale checks to the risk and stop repeated fixes. The goal is a lower **cost per accepted task**. See **Benchmark** below.

## What do you want to do?

These Pi examples assume a full install. Use `/skill:phu-workflow` for the whole process or call a guide directly for just that step. In other hosts, select the skill by name.

| Goal | Pi command |
|---|---|
| Build a feature | `/skill:phu-workflow Filter orders by status.` |
| Plan first | `/skill:phu-workflow Plan checkout. Do not edit files.` |
| Diagnose a bug | `/skill:phu-diagnose Why does refresh empty the cart?` |
| Review code | `/skill:phu-review Compare this branch with main. Cite regressions by line.` |
| Verify behavior | `/skill:phu-real-test Try valid and invalid passwords in a browser.` |
| Assess risk | `/skill:phu-production-gaps What happens if a refund request is sent twice?` |
| Explore a project | `/skill:phu-onboard Find the entry point and test commands.` |
| Plan a screen | `/skill:phu-frontend Lay out the orders page for mobile.` |
| Define requirements | `/skill:phu-requirements Write acceptance criteria for order cancellation.` |
| Triage a project | `/skill:phu-rescue Identify fragile modules before proposing a rewrite.` |

## Install

Run from the extracted package with Python 3.9+. Replace `PROJECT` with your project directory. Choose **one** command. Add `--dry-run` to preview or `--profile core` for a smaller coding set.

| Host | Command | In a new session |
|---|---|---|
| Codex | `python install.py PROJECT --host codex` | `$phu-workflow` followed by the task |
| Claude Code | `python install.py PROJECT --host claude` | `/phu-workflow` |
| Antigravity | `python install.py PROJECT --host antigravity` | Ask to use the `phu-workflow` skill |
| Pi | `python install.py PROJECT --host pi --with-pi` | `/skill:phu-workflow` and `/workflow status` |
| Other agents | `python install.py PROJECT --host portable` | Use the prompt below |

> Read and follow `agent-guides/skills/phu-workflow/SKILL.md` for this task. Open only relevant guides. Report checks you cannot run. Task: …

No Python needed if the agent can read the checkout: point it to `skills/phu-workflow/SKILL.md` and keep sibling directories together. For text-only agents, paste the entry file and relevant guides. Instructions alone cannot run checks.

Codex and Antigravity share `.agents/skills`; install once per project. Claude Code uses `.claude/skills`, Pi uses `.pi/skills`. If your version reads a different directory, pass it directly, e.g. `python install.py PROJECT/.agent/skills`. Existing names are refused. No project rules are edited.

**Pi only:** omit `--with-pi` for skills alone. For a user install use `python install.py ~/.pi/agent/skills --with-pi`. Inspect the code before trusting an extension. Do not load two extensions registering `/workflow`. See [modes, quota and limits](docs/architecture.md). Other hosts get Markdown guidance, not Pi checkpoints or automatic retries.

| Add to the install command | Included guides, plus the entry skill |
|---|---|
| `--profile core` | 13 coding guides |
| `--profile frontend` | Core + 15 frontend guides |
| `--profile project` | Core + 10 project guides |
| `--profile full` (default) | All 38 guides |

## Workflow

For a simple question, answer directly without opening the catalog or running implementation checks. If the request also includes edits, use the highest risk across the request and affected files.

| Risk | Example | Required checks |
|---|---|---|
| Tiny | Correct a typo without changing behavior | Inspect the final diff against the request |
| Low | Edit documentation | Check the final version against the request |
| Medium | Fix a shopping cart | Also exercise the real user path and an edge case |
| High | Refunds, permissions | Also verify business rules and get independent review |

Every edit invalidates earlier evidence. Retry only when a check fails or you reproduce a defect and have a new hypothesis. Allow at most one extra repair round for Tiny/Low and two otherwise. If evidence is missing, verify rather than edit. Report blockers. The skill guides the agent; the host controls automatic retries.

## Models and permissions

| Role | Responsibility |
|---|---|
| Main model | Plan, implement and report what was verified |
| Independent reviewer | Inspect the final high-risk change when authorized |

Choose your provider and model in your host. Without an authorized reviewer, review stays **pending**. The optional Pi extension does not launch reviewers, install Git hooks or grant permissions.

## Benchmark

These measurements predate the Tiny tier and direct guide links. The current version has not been benchmarked.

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

## Documentation

[Install](install.py) · [Workflow rules](skills/phu-workflow/SKILL.md) · [38 guides](skills/phu-workflow/catalog.md) · [Models and permissions](docs/architecture.md) · [Testing, updates and removal](docs/architecture.md)

## Credits

phu-workflow grew out of the author's Pi setup, which includes [mattpocock/skills](https://github.com/mattpocock/skills), [emilkowalski/skills](https://github.com/emilkowalski/skills) and [chrome-devtools-axi](https://github.com/kunchenguid/chrome-devtools-axi). The guides here were written for this package and do not redistribute those skills. [Sources and license boundaries](THIRD-PARTY-NOTICES.md).
