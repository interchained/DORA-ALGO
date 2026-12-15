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
