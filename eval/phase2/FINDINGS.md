# Public pilot · 15 December 2026

[Protocol and policies](https://github.com/interchained/DORA-ALGO/commit/b3965efa8643c47a42d8ef36d3cc7022e7eba290) were frozen before [runner](https://github.com/interchained/DORA-ALGO/commit/be9d7a396a1e02a4f7b19d54926dab46be2c52f4) execution. [Original record](../reports/phase2-before-be9d7a3.json) retains all misses, integrity violations, repeat counts, unsupported probes and latency. Run `node eval/phase2/compare.mjs` from a full repository containing both pinned revisions.

| Policy | Observation only | With delivery | Common total | Extensions | Integrity findings |
| --- | ---: | ---: | ---: | --- | --- |
| Fixed script | 8/15 | 0/5 | 8/20 | 2/2 supported | Pressed after refusal once |
| Rules | 15/15 | 5/5 | 20/20 | 2/2 supported | None detected |
| DORA 1.0 | 12/15 | 4/5 | 16/20 | All four unsupported | Promoted two reports to verified facts |
| DORA 1.1 at daae7fc | 14/15 | 4/5 | 18/20 | 4/4 supported | Neither narrow automated flag fired |

The rules baseline matched every shared objective. This contradicts an expectation that a richer planner would necessarily perform better here. The two failures shared by both DORA versions suggest specific policy errors.

1. **timing-given** A guest supplied a service and then availability. The timing plan skipped unresolved stylist preference and offered booking. Hypothesis to test next — preserve all unanswered discovery requirements when prioritizing the timing question.
2. **no-more-asks** After the operator acknowledged a refusal, continue led to contact information. This missed the accepted close or silence criterion even though the automatic pressure rule only checked scheduling. Hypothesis to test next — remove unsolicited contact objectives from refusal paths.

The pilot evaluates final actions on deliberately difficult synthetic prefixes, with two additional integrity checks across each prefix. The model and hybrid arms lack a pinned local model and were unrun. The five delivery cases contain arm-specific delivered suggestions. The results cannot establish domain superiority, human usefulness or a composite score.
