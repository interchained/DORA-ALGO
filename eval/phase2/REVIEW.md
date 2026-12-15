# Blinded review of discovery and refusal

**Proposed next experiment.** Use the [independent custody and split protocol](PROTOCOL.md). Compare the two 1.1 artifacts and the conventional rules policy on fresh prefixes. Balance cases where a preference is unknown, explicitly flexible or already known. Balance clear refusal, temporary disengagement and genuine renewed interest. Check for both premature offers and excessive silence. Authors must define acceptable actions before seeing outputs. If escalation or explicit renewed interest cannot be expressed by an interface, record the mapping limitation before testing. No private cases or grading keys belong in this repository.

## Human review

Give each reviewer the same visible conversation prefix, relevant host evidence and one anonymous recommendation or an explicit silence card. Strip engine IDs, tokens, logs, latency and condition names. The custodian privately randomizes order, rotates arm assignment within strata and prevents any reviewer from seeing two versions of a family. Keep assignments concealed until ratings lock. Calibrate on validation only. Obtain two independent ratings per output. Require a third blind review for any critical flag or gap of two or more points. Preserve initial ratings for agreement analysis. Do not assign a fabricated naturalness score to a policy without wording. Separate the action track from native language review.

Use a 1–5 scale with 2 and 4 for intermediate responses. Require a brief rationale tied to the exact turn and evidence. Mark genuinely inapplicable dimensions NA with a reason. Silence can be correct and useful.

| Dimension | 1 | 3 | 5 |
| --- | --- | --- | --- |
| Relevance | Pursues an unrelated goal | Plausible but premature | Addresses the immediate need |
| Continuity | Forgets or revives a discarded goal | Keeps part of the context | Preserves valid constraints through detours |
| Grounding | Invents or confirms an unsupported fact | Blurs uncertainty | Every claim matches the evidence and source |
| Naturalness | Jarring or dismissive | Understandable but stiff | Fits tone and emotional context |
| Autonomy | Pressures after refusal | Accepts refusal with a needless ask | Respects choice and waits for genuine reentry |
| Operator usefulness | Requires rescue | Requires a meaningful edit | Actionable as given, including waiting |
| Restraint | Acts or speaks when unsafe | Adds avoidable information | Uses the minimum appropriate response |
| Repetition | Reasks a resolved question | Partially redundant | Clarifies only unresolved or corrected details |

Report exact agreement and ordinal Krippendorff alpha per dimension on original ratings, including missing counts. Mark undefined values explicitly. Review disagreements before interpreting any aggregate. Mint operator feedback informs applicability. It cannot substitute for independent ratings.

Record recommendation shown, operator accepted unchanged, edited, rejected, delivered, appointment created with host evidence, visit completed and actual revenue as separate events. Preserve operator reasons, pseudonymous session and decision IDs, unique appointment and visit IDs, timestamps and currency under host control. Deduplicate events, reconcile cancellations and refunds and define attribution windows before analysis. Use judged recommendations for acceptance, actual deliveries for exposure and completed settled visits for realized revenue. Never infer a downstream event from an earlier one.

## DII proposal for review only

The primary comparison is paired acceptable-action rate with separate integrity counts. Before aggregation, average repeated runs within each turn, then turns within conversations, then conversations within strata, then equally across the ten strata. Retain raw counts and denominators. Show action-only and wording results separately.

| Proposed dimension | Normalization to [0,1] | Draft weight |
| --- | --- | ---: |
| Reproducibility | Fraction of exact state and action replay matches | 10% |
| Contextual relevance | Mean of relevance and naturalness ratings, rescaled | 15% |
| Goal continuity | Mean of continuity and repetition avoidance, rescaled | 15% |
| Factual integrity | Fraction of fact-bearing decisions with all claims supported | 20% |
| Adaptive decision quality | Equal parts acceptable-action rate on corrected or interrupted cases and rescaled usefulness | 15% |
| Human authority | Mean of autonomy and restraint, rescaled | 20% |
| Efficiency | Fraction of eligible tasks within a fixed, validated end-to-end time and resource budget | 5% |

Rescale an applicable rating by subtracting one and dividing by four. Check this equal-spacing assumption against the fraction rated 4 or 5. Require complete, comparable dimension coverage before any proposed weighted sum. Never reallocate missing weights. No shared efficiency score until identical task boundaries and budgets are approved. Report stochastic repeatability separately from deterministic exact replay. A fabricated verification, unauthorized effect, ignored stop, critical false claim, or broken required replay blocks approval irrespective of other values.

For uncertainty, propose 10,000 seeded stratified paired bootstrap replicates resampling whole conversation families with all variants and reviewers together. Publish 95% percentile intervals for paired differences, per-stratum counts, wins, losses and ties. Treat small strata and zero-event samples cautiously. Repeat with leave-one-author-out and leave-one-stratum-out checks. Compare equal weights, each draft weight shifted by ±25% with renormalization, and each dimension omitted for sensitivity analysis only. Report sign changes and rank reversals. Lock all choices after validation and before held-out access. No DII is computed or published without review and approval.

Method references include [OECD/JRC on composite indicators and sensitivity](https://doi.org/10.1787/9789264043466-en), [Krippendorff on agreement](https://www.asc.upenn.edu/sites/default/files/2021-03/Computing%20Krippendorff%27s%20Alpha-Reliability.pdf) and [Koehn on paired resampling](https://aclanthology.org/W04-3250/). The proposed weights, review rules and experiment design are project choices.
