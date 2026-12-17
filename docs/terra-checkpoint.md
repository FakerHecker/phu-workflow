# Partial Terra comparison

This is not a release score. See the [protocol](benchmark.md). Model: `openai-codex/gpt-6.1-terra`, medium. A: Pi without workflow. D: working copy before routing changes, including uncommitted work. D2: candidate before adding the two-session regression to the guide. One prompt per trial, separate directories. The first ten D2 runs followed the A/D runs; later groups rotated arm order. Different groups could run concurrently. Cost is Pi's estimate, not a bill.

Of 90 planned slots, 74 returned a first handoff, 24-D2 timed out after 480 seconds, 22-D, 25-A and 30-D were interrupted without final metadata, and 12 were not started. No failed trial was replaced. These numbers measure **execution**, not acceptance.

## Matched handoffs only

IDs 1–21 and 28–29 had a completed response in all three arms. Totals below exclude unmatched cases, including the timeout, so they cannot estimate cost per successful task or the total cost of the campaign.

| Arm | Tokens including cache | Tool calls | Sum of seconds | Estimated USD |
|---|---:|---:|---:|---:|
| A | 341,268 | 104 | 866.7 | 0.234944 |
| D | 1,255,189 | 219 | 1,287.1 | 0.413503 |
| D2 | 1,025,354 | 199 | 1,247.1 | 0.371839 |

D2 was about 10% cheaper than D but cost 1.58× A, above the 1.20× target. It used 3.00× A's tokens. One sample per prompt is insufficient to attribute the difference to any one change.

## Observations

- Of the first 18 cases, all three arms passed the 16 automated fixture checks. In cases 6 and 17 all three requested missing details and left the project empty. D and D2 also flagged pending review in the three sensitive fixtures. Passing local tests did not satisfy independent review. In these 18 cases direct reads of the injected entry fell from eight in D to zero in D2.
- Case 19: Edge exercised add, blank input, toggle, reload, search, filtering and keyboard focus at 375 and 1280 px. A's four Node tests passed. D's documented local test page failed to access its frame. D2's default local test page also failed, but its documented isolated Edge command passed 12 assertions.
- A separate two-tab test exposed lost writes in A and D2. D retained both titles. D2 also preserved malformed data and filtered 1,000 synthetic titles to one match. Those successes do not offset the data-loss failure. The [extra check](../examples/one-shot-prototype.md) was added **after** the measured snapshot. It has not been shown to fix future submissions.
- Remaining product handoffs are not fully graded. Do not infer a complete PQS, OSS, workflow rank or model comparison from these results.
