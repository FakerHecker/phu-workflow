# Compare first handoffs

[Cases](../tests/bench/cases.json) cover 3 cosmetic edits, 4 bugs, 4 API functions, 5 web apps, 4 Android apps, 3 UI tasks, 3 sensitive synthetic functions, 2 recovery tasks and 2 ambiguous requests. IDs are one-based array positions. Keep prompts, grader and hidden vectors outside the working directories. An authorized question is the expected result of an ambiguous task, not a successful product build.

See the [partial Terra comparison](terra-checkpoint.md) for the difference between a handoff, a functional pass and product acceptance.

## Run

Use a disposable machine with Pi, Python 3.9+, Node 24+, the selected model and any required platform SDKs. Never give the trial access to real data, devices, repositories or ambient secrets. A temporary directory, Pi's offline flag and prompt restrictions are **not** sandboxing. Use host isolation for filesystem and network access. Do not run inside a subagent that disables extensions.

Keep two separate source snapshots with `pi/` and `skills/`. A loads neither, D loads the baseline entry and Pi extension, D2 loads the candidate (current checkout by default). This is not a comparison against automatically loading all 43 guides. For this runner use an explicit provider/model supporting medium reasoning. The runtime itself does not select one.

```sh
python -B tests/bench/run.py --baseline /path/to/old --output /path/to/new-results --model provider/model --arms A D D2 --ids 1 2 3 4 5 6 7 8 9 10
```

First inspect the printed schedule. On Windows pass `--launcher` with the absolute path to Pi's JavaScript launcher. Adding `--execute` starts billable trials with the same tools, fresh directories, no session, one prompt and 480 seconds per trial. Rotate the first arm across tasks. Use a new output directory for every repetition. Review timeouts and incomplete logs before starting more runs. Do not discard incomplete trials or retry a poor handoff in place.

After reviewing generated files in isolation, run the grader on the disposable host:

```sh
python -B tests/bench/grade.py /path/to/new-results --execute
```

Keep `events.jsonl`, stderr, generated projects and signing keys private. The grader uses temporary copies, not the original submission. `functional` means only that the fixture checks passed, not that the review, safety or product gates passed. A null result requires manual inspection. A `blocked` flag records a workflow tool call, not an automatic quality failure. Check the reason, including requests for clarification and pending independent review. A has no workflow tool, so absence of that flag is not proof of clearance.

## Assess

1. Check the first handoff against each task's criteria, not just its final message. For a product, launch it cleanly, exercise real controls, trigger a failure and recover, restart, check device sizes, keyboard and long inputs. Inspect tests for meaningful assertions. Use the [eight-row example](../examples/one-shot-prototype.md) for the reading tracker.
2. Record pass, fail, unverified or not applicable with reason and evidence per criterion. Never replace missing device tests with source inspection. One-shot acceptance requires all mandatory outcomes and applicable gates, no extra prompt, manual fix or intervention. Report successful over all attempted product trials, including blocked trials. Keep workflow quality distinct from product quality.
3. Sum reported usage including cached tokens, tool calls, times and estimated costs by arm on matched cases. Missing cost is unknown, not zero. Divide total cost including failed attempts by accepted trials only when that count is known and positive. Include grading and reviewer costs separately if measured. Use unseen tasks and repeated, order-balanced runs before claiming reliable gains.
