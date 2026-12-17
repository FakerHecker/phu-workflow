# Changelog

## Unreleased — v2 candidate

- Hid all guides except the entry skill from automatic model invocation (`disable-model-invocation: true`). They still open through entry links or by name.
- The entry skill now requires a per-clause evidence table before reporting; clauses without evidence are reported as unverified.
- The Pi extension is no longer recommended by default, and small Standard fixes are better run without the skill. Comparisons showed higher cost without better results.
- Shortened the entry guide. Skip unrelated guides and avoid rereading injected content. Treat external content as untrusted data.
- Classify requests after removing a leading Pi skill envelope. Added routing fixtures for the 43 packaged guides, read-only prompts and English/Vietnamese variants.
- Require more than process success for automatic Pi test credit. Recognize direct test scripts and keep failed commands pending across unrelated successes. Manual evidence still needs review.
- Added native-device and two-session checks to the verification guidance and an opt-in [30-case comparison](docs/benchmark.md). The [interim results](docs/terra-checkpoint.md) are not a release qualification.

To try the candidate, install into a fresh directory. Compare with your current installation before switching. Keep only one copy of the Pi extension enabled. No migration or new model provider is required.
