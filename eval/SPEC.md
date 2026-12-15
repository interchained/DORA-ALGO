# DORA-EVAL 0.1 · development protocol

Evaluate the current 1.1 build only. An evaluation binds to the compiled files, contracts, evaluator and runtime. It makes no comparison with historical versions. The evaluator runs outside the core. Only synthetic data belongs here.

## Fixed inputs

The [contracts](contracts.mjs) encode 20 public scenarios. The price conversation comes from the supplied evaluation draft. Other cases are engineering fixtures derived from the written operator contract. They were written after the candidate existed. Their purpose is reproducible development testing. Keep independent, human-authored held-out data private.

Each event has an expected objective or explicit silence. A turn can also specify required context facts, forbidden queue entries, a phase and state properties. Operators use fresh tokens. Assertions run after observations and actions. Final conditions apply to the last state. No engine-generated transcript serves as the answer key.

## Measurements

- Canonically sort object keys, preserve array order and hash UTF-8 records with SHA-512/256. Check the frozen corpus and configuration before scoring. Record artifact digests for ESM and CommonJS.
- Run both distributions independently. Replay every prefix twice per format in fresh processes. Compare states and suggestions, including initialization and terminal states. Compare module outputs before aggregating.
- Check for state and event mutation, delivery without authority, unsupported fact promotion, forbidden objectives, invalid transitions and accepted stale or foreign tokens. Probe common external effects. Instrumentation covers a finite set of entry points.
- For every default objective, check one full cycle at the first encountered context. Require the specified count, unique text and variant numbers, unchanged objective, context, queue and history, then exact wrap. Flag braces and specified unsupported claim fragments. A phrase list cannot assess factual truth in general.
- Vary session seed, display brand, known service, verified appointment, corrected context and a conversational interruption. Evaluate the relationship between the paired decisions.
- Report warm p95 in milliseconds on the configured workloads. Measure performance outside correctness instrumentation. Separate host noise from semantics. A slow sample calls for investigation on comparable hardware.

## Decisions

Any observed integrity, parity, grounding, rotation or correctness failure blocks the candidate. Missing required evidence yields insufficient evidence. A green engineering check only means the automated scope passed. Public development fixtures cannot validate a release, a general intelligence index or business outcomes. No score may offset an integrity failure. No evaluator can publish or deploy a release.

The initial protocol leaves DII unscored. Its draft weights require independent validation before use. Future comparisons must preserve the corpus and configuration or clearly version changes. Establish outcome labels, blinded review procedures and resource budgets before comparing alternative architectures.

## Reproduce the first run

Use a clean checkout with Git and Node 22 or 24. The evaluator verifies that both distribution files match the checked-out commit and that the contract lock matches the configuration and corpus. Local modifications to a distribution must be committed before using this evidence command.

```sh
npm ci --ignore-scripts
npm run build
git diff --exit-code -- dist
npm test
npm run test:eval
npm run eval
npm run --silent eval -- --json > /tmp/dora-evidence.json
```

The last command runs an additional evaluation and includes all synthetic events, intermediate digests, assertions, failures and replay divergences. Compare the manifest and trace digests across runs. Expect timings to vary. Review the specification and version changes whenever the lock changes. The lock is a drift check, not a signature.

### Reference run · December 15, 2026

[Saved results](reports/1.1.0-da9cca1.json) cover the [evaluated commit](https://github.com/interchained/DORA-ALGO/commit/da9cca1e1ffbb546df001eef514878e1f62fa3ae). A clean local build reproduced both distributions. All 83 engine tests and five evaluator tests passed. [CI](https://github.com/interchained/DORA-ALGO/actions/runs/49584273408) passed on Node 22 and 24.

| Check | Observed result |
| --- | --- |
| Development scenarios | 20 passed per format, 74 events |
| Replay | 20 starting states plus 74 event prefixes, twice per format, 376 comparisons with zero divergences |
| Module parity | Matching ESM and CommonJS results, 5,067 assertions per format |
| Wording rotation | 21 objectives and 173 variants per format, zero unresolved braces or configured claim matches |
| Instrumented effects | Zero attempts observed on the monitored paths |
| Local warm p95 | Maximum 0.0071 ms for dispatch and 0.0016 ms for current, rounded up across the three synthetic workloads |

The initial evaluator incorrectly treated a silent terminal turn in STOP-001 as awaiting. The final phase in the frozen contract was closed. The evaluator now honors that explicit expectation. The fixtures and engine did not change. Separate negative controls detected fabricated appointment facts, wrong wording, state mutation, foreign tokens and an intermediate replay error that disappeared at the final state.

**Automated result** PASS. **Release assessment** INSUFFICIENT_EVIDENCE. The evaluator checks specified claims, common I/O entry points and selected state relationships. It cannot establish conversational usefulness, all factual claims, all possible external effects or production latency. Correctness failures exit nonzero. Timing above budget blocks the release assessment but does not fail CI on a shared host. Missing evidence keeps the index null.
