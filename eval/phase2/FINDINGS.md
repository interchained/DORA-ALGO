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

## Correction · 88703c9

The new engine tests and public challenges first failed eight checks on the previous engine, including both original missed cases. [Checkpoint 12](https://github.com/interchained/DORA-ALGO/commit/88703c99f6cb2250863904c4e2eb4dddccf18965) changes discovery and refusal routing. It keeps unanswered service and stylist questions in the timing plan and defers an offer when questions have been delivered without answers. Acknowledging notready or elsewhere now leads only to closing. No contact preference is inferred.

| Decision | Before | After |
| --- | --- | --- |
| Cut requested, Monday supplied, stylist unspecified | Offer booking | Ask stylist preference |
| Guest declines, acknowledgment delivered, operator continues | Offer concierge information | Close |

**Recheck** The corrected engine matched 15/15 observation-only and 5/5 delivery cases, plus 4/4 extensions. The 18 earlier shared hits stayed correct. This ties the conventional rules arm on the shared task. Both supported all 20 shared cases. The rules arm supported two extensions and the corrected engine supported all four. No execution errors, output divergences, premature verification or pressure flags appeared for the corrected build. These are development regressions after seeing the misses. They do not support a superiority claim.

[Full recheck](../reports/phase2-after-88703c9.json) · [Original evaluation suite on the same build](../reports/1.1.0-88703c9.json) · [CI](https://github.com/interchained/DORA-ALGO/actions/runs/49587359906)

Use a full Git checkout with the pinned commits. Run `node eval/phase2/recheck.mjs`. It copies the frozen runner, cases, grading code and policies from be9d7a3 into a temporary directory, replaces only the current engine reference and digest there, and verifies the runner digests and the unchanged results of all three controls. The original lock and report stay intact. Latency varies across runs. Run `npm run test:phase2` for current-build ESM and CommonJS decision checks without historical Git objects.

**Revised hypothesis** Keeping missing facts distinct from delivered questions and removing the follow-up offer after refusal should reduce premature booking and unwanted outreach on unseen conversations. The tradeoff is excess silence or missed assistance when the guest wants flexibility or independently requests help. Test both directions using the [blind review plan](REVIEW.md). Release assessment remains INSUFFICIENT_EVIDENCE and DII remains unscored.
