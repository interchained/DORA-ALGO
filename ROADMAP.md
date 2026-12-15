# DORA engineering roadmap

Intelligent Determinism is the design philosophy. DORA is the reasoning architecture. Concierge Engine is its first implementation. All dates are planning targets. Release tags, deployment and public branding require separate decisions.

## Phase I · Integrity · December 2026

The baseline is [v1.0.0 at 80d9be8](https://github.com/interchained/DORA-ALGO/commit/80d9be8). The v1.0.1 changes are an intermediate checkpoint. The v1.1.0 branch remains under review. Never overwrite an earlier benchmark or treat a passing regression suite as operational sign-off.

| Evidence needed | Implementation on the branch | Remaining verification |
| --- | --- | --- |
| Legal transitions and deterministic replay | [Contract](DORA-SPEC.md), 49 state/event cases, 361 ordered signal pairs, replay of 384 event prefixes per format | Replay frozen scenarios in fresh processes. Expand coverage when a new state or signal is added. |
| Inspectable decisions and provenance | Field source revisions, suppression reasons, replay trace and distinct appointment report flag | Independently check corrections, conflicting inputs, interruptions and refusal. Verify the host omits unknown appointment flags. |
| Presentation isolation | Per-session identity and wording packs, rotation through 173 built-in alternatives | Test changes of brand and seed. Review each deployment's factual claims and permissions. |
| Regression and performance | Locked compiler, clean ESM/CJS builds, Node 22 and 24 CI, synthetic latency measurements | Evaluate identical artifacts with versioned scenarios, preserve failures and document sample sizes. |

**Exit criterion** Each decision must be reproducible and attributable to inputs. Require independent evaluation, coverage of critical claims and human review of deployment facts. The current tests cover selected paths. They cannot establish correctness for every conversation.

### Next engineering actions

1. Freeze the evaluation contracts, operator actions, expected outcomes, negative cases and configuration separately from engine code. Use the current 1.1 artifacts for the first DORA-EVAL run. Earlier v1.0 tests remain historical regression evidence.
2. Evaluate both module formats of the current build. Save the result as a reference for future revisions. Capture the artifact, corpus, evaluator and configuration digests. Distinguish unsupported operations from behavioral failures. Record replay of intermediate decisions, rotation, factual constraints, module parity and latency.
3. Keep private held-out conversations out of this repository. Record human assessments separately. Leave the proposed intelligence index unscored until weights, review methods and minimum evidence are agreed.
4. Review the findings before changing the reasoning core again. Add regressions without quietly replacing earlier expectations. A candidate verdict never triggers an external action.

## Later phases

| Target | Capability to develop | Evidence required to advance |
| --- | --- | --- |
| 1.2 · January 2027 | Rank concurrent goals, reconcile conflicting reports, make wording sensitive to context, avoid repetition, and define human escalation. Build on the existing explicit interruption stack and unknown signal. | Blind multi-turn comparisons on a held-out set show improved continuity with deterministic replay retained. |
| 1.3 · February 2027 | Move objectives, predicates, policies and domain language behind a shared core. | A salon and a materially different domain run without edits to the core. |
| 1.4 · March–April 2027 | Compare versioned policies on a fixed corpus with operator acceptance, relevance, repetition, factual accuracy and operational outcomes. | A controlled revision improves preselected metrics with all integrity gates intact. |
| 2.0 · Q2–Q3 2027 research | Test a portable reasoning interface. Explore optional governance, temporal storage, host actions and classifiers through adapters. | Demonstrate offline standalone reasoning and human authority with adapters absent and present. |

Oracle owns the algorithm, specification, evaluator and benchmarks. Muse owns CRM integration. The Architect directs strategy and decides operational validation at Mint. Optional Continuum, NEDB, OneLink, Ginobili, Imagine and external model adapters are research proposals. Keep runtime dependencies at zero. Compare scripted, rules-based, prior DORA, generative and hybrid approaches only with equivalent inputs and blinded review where feasible.

The original backlog gives detailed tasks for the first two sections and totals for ten more. Track verified capabilities here until the missing item definitions are available. An aggregate completion percentage would imply more precision than the evidence supports.
