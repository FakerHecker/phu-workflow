---
name: phu-backend
description: Design or verify API contracts, state changes, local persistence, retries and recovery in a prototype or existing service.
disable-model-invocation: true
---

# Follow one write from input to readback

Keep repo and phu-workflow risk rules. When invoked alone require authorization and independent review for sensitive writes. Use only the layers the task needs. A browser-only prototype may need a storage adapter, not an HTTP service.

- Name the owner, stable ID, allowed transition and observable result. Write an example input, output and rejected case. Check the existing caller and schema before changing either. Keep IDs stable when sorting or filtering. Distinguish zero, false, missing and empty values.
- Validate at the trusted boundary. For protected resources, check the actor's permission on the specific object, not just sign-in. Treat auth, sensitive records and schema migration as Strict. Use disposable fixtures only. No migration or destructive operation without approval.
- State what survives refresh, process restart or a failed save. Do not report success before a write succeeds. On malformed stored data, preserve the original and offer a safe recovery path. Never silently replace it with sample records.
- For retries, distinguish a repeated request from a second intentional action. Use a stable request key or unique constraint where appropriate. Keep related writes atomic. For concurrent edits, define which update wins or how conflicts are surfaced. Avoid repeated queries per row.
- Return useful errors without secrets or private fields. If diagnostics are needed, prefer a request ID, operation and outcome over raw payloads. Bound retries and timeouts on external calls.

## Prove the contract

Test through the actual public entry point. After a successful write, read independently. After invalid input or a failed save, compare against the prior state. For retryable operations repeat the same request and verify the expected count. Add a denied or concurrent case when applicable. Report which cases ran, which were simulated and which remain blocked. Do not introduce infrastructure just to satisfy a checklist.
