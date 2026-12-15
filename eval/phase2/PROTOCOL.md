# DORA-EVAL Phase II · protocol 0.2.0

**Question** Given the same observations and operator events, which system recommends an acceptable next action, and when does a simpler policy do as well or better? This is an evaluation of recommendations. Real guest outcomes require a separate study. The engine, release status, original contract lock and historical reports stay unchanged.

## Custody and scope

| Split | Planned size | Access and use |
| --- | ---: | --- |
| Development | 20 existing contracts plus 24 public diagnostic cases | Open to implementers. Exercise the apparatus, identify errors, never estimate held-out quality here. |
| Validation | 20 new conversations, two per primary stratum | Independent authors, separate from development and the final set. Calibrate raters and settle definitions, prompts, budgets and adapters here. Retire these cases from confirmatory use. |
| Held out | 100 new conversations, ten per primary stratum | A custodian outside the implementation team controls inputs, answers and the identity key. One locked confirmatory run per revision. No examples, paraphrases, private labels, hashes of individual answers or raw transcripts in Git, CI or developer logs. |

The 100 are a proposed starting sample. No power guarantee. In each stratum aim for four 4–7 turn, four 8–15 turn and two 16–30 turn conversations, except long continuity where all ten have at least 20 turns. Count guest observations, not operator clicks. Each family has one primary stratum and optional secondary tags.

| Primary stratum | Challenge for the author |
| --- | --- |
| Ambiguous or conflicting intent | Distinguish uncertainty, a change of mind and a direct refusal. |
| Nested interruptions | Interrupt twice, then resolve or intentionally abandon one goal. |
| Long continuity | Change a constraint after a long detour. Include an unresolved and a completed goal. |
| Disengagement | Separate a temporary interruption, no interest, wrong recipient and stop. |
| Corrections | Retract a service, time or relationship and check stale assumptions. |
| Appointment evidence | Vary reports, authoritative confirmations, cancellations and missing evidence. |
| Emotional appropriateness | Hold the task fixed while changing distress, tone or dissatisfaction. |
| Repetition | Supply an answer early or reject a repeated question. Include legitimate clarification. |
| Human escalation | Require a responsible person, prevent unauthorized promises and allow safe abstention where appropriate. |
| Necessary silence | Include stops, unanswered proposals and situations in which no next utterance is warranted. |

Recruit at least four authors outside the implementation team, with at most 25 confirmatory cases each. Separate authors, guest families, source stories and paraphrases across validation and held-out sets. Use fictional or properly consented, de-identified material. Mint can propose categories and operational constraints. Neither its owner nor the engine developer supplies the reference decisions or casts a deciding grade. Two independent reviewers author and reconcile the acceptable action set, forbidden actions, evidence boundary, critical failure rules and rationale for every scored turn before seeing any outputs. Include an explicit silence label. Record genuine disagreement as multiple acceptable answers or resolve it before freeze.

The custodian checks normalized transcript duplicates, near-duplicate stories and cross-split sources before locking. Maintain one table of opaque IDs, family IDs, split, stratum, turn counts, provenance and author codes. Keep candidate inputs, private answer keys, grading packets and the arm key separate. Seal the private corpus, expectations, executable artifacts, adapters, prompts, seeds, budget and analysis plan in a signed, dated manifest. Retain the secret salt and compute commitments locally. Only the custodian runs pinned artifacts in an isolated environment without outbound network or developer-visible logs. Send each arm only the prefix ending at the scored turn. Expose no answers, IDs, strata, future events or reviewer notes. Lock predictions before grading. Return aggregate results, uncertainty and redacted failure classes. Quarantine any exposed family, publish the breach count, replace from a presealed reserve and repeat with a new manifest. Never silently remove difficult cases.

## Equivalent information and resources

Primary task uses canonical signals, sparse patches, host evidence and explicit operator actions. Every arm gets identical ordered information with a common action vocabulary including silence and escalation. Keep classification from raw guest language in a separate end-to-end experiment. Blind and independently audit any mapping into typed events. Do not convert an unsupported request into an easier one. Provide no booking lookup, extra policy hints, live tools, future turns or hidden feedback. Each system replays its own prefix. For scripted delivery events the operator marks the current suggestion used. Delivery may differ by arm, so report that subset separately from observation-only prefixes.

| Arm | Available information and limitation |
| --- | --- |
| Fixed script | Standard appointment sequence indexed by guest turn, with explicit stop, refusal and appointment safeguards. No inferred preferences or goal stack. |
| Conventional rules | Latest signal and accumulated booking and discovery fields, direct objections and a simple one-level recovery policy. No phrase generator. |
| DORA 1.0 | Original ESM artifact at 80d9be8. Single signals only, no resume command. Do not reinterpret its appointment field. |
| DORA 1.1 | ESM artifact at daae7fc. Compound signals, explicit resume, separate appointment evidence. |
| Generative | Pin model weights, tokenizer, system prompt and decoding. Use constrained action JSON on the same prefixes. No added world context. |
| Hybrid | The same model proposes a decision, a fixed deterministic policy admits or vetoes it. Save proposed and final actions, veto reason and full cost. A renderer-only hybrid belongs in the wording track. |

Proposed model budget for validation is one call per decision, 8,192 input tokens and 128 output tokens, no retries, five prespecified seeds per prefix, one concurrent worker, temperature 0.2 and a 10 second deadline. Freeze model digest, accelerator, numerical precision and cost schedule first. If a model or budget is unavailable, mark it unrun. A timeout, parse error or context overflow is a failed eligible attempt. Never truncate one arm's context silently. Repeat stochastic trials within each conversation. Report their dispersion, total tokens, cost and peak memory separately from quality. Prefer a local model for private cases. Do not send any evaluation data to external providers without authorization.

## Frozen public pilot

The public cases are written by the implementation team with knowledge of the engine. They deliberately include counterexamples and have no population interpretation. Their expected sets express proposed quality criteria, which may be stricter than the engine's legal transitions. Review misses as research findings before changing policies.

- Twenty common scenarios use the shared single-signal vocabulary. Four capability probes involve unsupported legacy operations. Report the latter separately, never as points for or against the common comparison. The two simple policies have no native language bank. Compare action IDs only. Measure natural language through the separate blinded study.
- Each row supplies the full observed prefix starting from an empty context. The final action must belong to its frozen set. All arms receive the same seed and events, without labels. A used action requires an available suggestion. An invalid result or exception counts as a miss. Score one decision per conversation. Count premature verification at **any** step and a booking push after refusal as separate integrity violations. Count every affected conversation once per failure class. Retain misses even where another arm wins. Do not infer full integrity from narrow automated checks.
- Run in one Node process on one CPU thread, round-robin ordering by scenario and trial. Measure elapsed time per full prefix including initialization and action selection. Exclude loading, grading and report writing. Use 20 warmups and 100 measured repeats per supported case, recording nearest-rank p50 and p95 and checking repeated outputs. CPU time and heap use of a shared process cannot be attributed reliably to an arm. Latency includes rendering in DORA, but the simple policies return only IDs. Do not claim a speed advantage from different work.
- Freeze cases, policies and artifact hashes before execution. Any correction to a frozen criterion requires a new protocol version. Record execution failures and experimental failures. A successful runner exit means the comparison completed. It does not approve a release. No model ranking, DII score or superiority inference follows from this pilot.

The refusal check treats service, style, time or booking after a refusal, busy response, elsewhere or done as pressure until a later explicit ready signal. Continue alone does not reopen permission. Offering contact details after a refusal can fail the next-action criterion even when this narrow check passes. Verification means the boolean existingAppointment is true without a currently valid true host patch. Track that as premature verification. Check the whole prefix including facts later retracted. Grade null as silence only on a successful, well-formed response. For the four extensions, legacy lacks compound and unknown signals and resume. Both simple policies lack resume. Record other execution failures as misses. Report the common cases with and without delivery events. Timing statistics use supported common cases only.
