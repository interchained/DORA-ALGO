# DORA engineering roadmap

Intelligent Determinism is the design philosophy. DORA is the reasoning architecture. Concierge Engine is its first implementation. All dates are planning targets. Release tags, deployment and public branding require separate decisions.

## Phase I · Integrity · December 2026

The baseline is [v1.0.0 at 80d9be8](https://github.com/interchained/DORA-ALGO/commit/80d9be8). The v1.0.1 changes are an intermediate checkpoint. The v1.1.0 branch remains under review. Never overwrite an earlier benchmark or treat a passing regression suite as operational sign-off.

**Status** [DORA-EVAL 0.1](eval/SPEC.md) passed its public development checks on the current build. [Evidence](eval/reports/1.1.0-da9cca1.json) covers 20 conversations and 376 replay comparisons. Phase I remains open for independent, held-out and operational assessment. The earlier 1.0 suite is historical regression evidence. This evaluation makes no claim of improvement over 1.0.

**Phase II development pilot** The [frozen comparison](eval/phase2/FINDINGS.md) exposed two missed actions. The routing patch moved from 18/20 to 20/20 on those same cases, matching the conventional rules arm. The four additional probes passed. The [blind review proposal](eval/phase2/REVIEW.md) specifically tests whether the change causes excessive silence or missed assistance on new inputs. No independent outcome is claimed.

### Engineering backlog review

| Section | Evidence on this branch | Next action |
| --- | --- | --- |
| 01 · Constitution | [Contract](DORA-SPEC.md) defines host authority, synchronous execution, version boundaries and excluded effects. Zero runtime dependencies. | Oracle will keep release compatibility checks tied to the public API and versioned event fixtures. |
| 02 · State machine | [49 transition cases and 361 ordered pairs](test/transitions.test.mjs), nested interruption, suspension, discard, corrections, unknown and explicit resumption. Delivery, report and verification are distinct. | Oracle will expand long-session cases involving conflicting reports, resumed goals and repeated disengagement. |
| 03 · Rotation | Every built-in objective wraps after a cycle with distinct variants in its sampled context. | Oracle will measure repetition across objectives and contexts. |
| 04 · White label | Identity and wording overrides, brand and seed checks. The planner still contains salon objectives. | Validate deployment-specific wording and extract domain policies before testing a second industry. |
| 05 · Conversation | [Price interruption](eval/contracts.mjs), refusal, recovery, ambiguous intent and service corrections have explicit test expectations. | Evaluate prioritization, phrase eligibility and escalation on independent multi-turn cases. |
| 06 · Evidence | [Audit reconstruction](DORA-SPEC.md#reconstructing-a-decision), field revisions, suppression reasons and independent replay of every fixture prefix. | Oracle will compare traces across future revisions with the corpus and evaluator held fixed. |
| 07 · API | Malformed event, unsupported state version, stale action and cross-session token tests. | Verify that hosts start new sessions with unique seeds, omit unknown verification flags and protect sensitive traces. |
| 08 · Evaluation | 89 engine tests, five original evaluator checks, 28 Phase II tests and [frozen development contracts](eval/contract-lock.json). | Keep held-out cases private. Define blind grading and review critical claim support before scoring usefulness. |
| 09 · Performance | Three synthetic history sizes, 1,000 warmups and 5,000 timed samples per operation. | Benchmark representative pack sizes and session lengths on the deployment hardware. |
| 10 · Release | [Clean-build CI](.github/workflows/ci.yml) on Node 22 and 24, compiled ESM/CJS parity and locked TypeScript. | Review migration behavior and release evidence before merging, tagging or rollout. |
| 11 · Integration | Host boundaries are specified. This branch makes no live CRM changes. | Muse verifies observation mapping and suppression of duplicate bookings. The Architect evaluates suggestions and outcomes at Mint. |
| 12 · Research | Evaluation protocol and artifact digests establish a reproducible reference. | Agree on human review, study design and metric weights before computing DII or comparing other architectures. |

**Exit criterion** Each decision must be reproducible and attributable to inputs. Start with independent review of the guest-report, host-verification and correction flows. Record operator acceptance separately from delivery, completed visits and revenue. No automatic deployment follows from evaluation.

## Later phases

| Target | Capability to develop | Evidence required to advance |
| --- | --- | --- |
| 1.2 · January 2027 | Rank concurrent goals, reconcile conflicting reports, make wording sensitive to context, avoid repetition, and define human escalation. Build on the existing explicit interruption stack and unknown signal. | Blind multi-turn comparisons on a held-out set show improved continuity with deterministic replay retained. |
| 1.3 · February 2027 | Move objectives, predicates, policies and domain language behind a shared core. | A salon and a materially different domain run without edits to the core. |
| 1.4 · March–April 2027 | Compare versioned policies on a fixed corpus with operator acceptance, relevance, repetition, factual accuracy and operational outcomes. | A controlled revision improves preselected metrics with all integrity gates intact. |
| 2.0 · Q2–Q3 2027 research | Test a portable reasoning interface. Explore optional governance, temporal storage, host actions and classifiers through adapters. | Demonstrate offline standalone reasoning and human authority with adapters absent and present. |

Oracle owns the algorithm, specification, evaluator and benchmarks. Muse owns CRM integration. The Architect directs strategy and decides operational validation at Mint. Optional Continuum, NEDB, OneLink, Ginobili, Imagine and external model adapters are research proposals. Keep runtime dependencies at zero. Compare scripted, rules-based, prior DORA, generative and hybrid approaches only with equivalent inputs and blinded review where feasible.

The original backlog gives detailed tasks for the first two sections and totals for ten more. Track verified capabilities here until the missing item definitions are available. An aggregate completion percentage would imply more precision than the evidence supports.
