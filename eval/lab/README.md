# Evaluation lab · operator and teacher handoff

Download the repository's [DORA-Eval-Lab.html](../../DORA-Eval-Lab.html) using GitHub's Download raw file control. Open the downloaded copy in a modern browser. It runs locally, sends no requests and needs no account. To regenerate from this checkout, run `npm run lab`. The bundle includes the compiled ESM engine, the Phase II public cases, the same objective evaluator and the lab code. CI verifies the generated file byte for byte.

## Run a conversation

- **Manual** lets you record signals, optional fictional guest notes, sparse facts and explicit operator actions. Text by itself is never classified. Blank fields retain previous facts. Enter a dash to retract a text field. Mark used records simulated delivery. Finish and save preserves the current decision without forcing the session closed.
- **Semi-auto** plays one scripted event per click. Inspect the rendered recommendation, field changes and evidence before advancing.
- **Automatic** runs a selected conversation, all 20 shared cases, the four capability probes or all 24. Repeats add new runs. The dashboard counts matched objectives over scored runs, separately from replay and integrity flags. Manual runs without a predefined answer are unscored.
- **Schedule** queues one or more future tests in local time. Automatic tests run when the tab processes their deadline. Semi-auto tests wait for the operator. Keep the tab open and device awake. A suspended tab processes overdue jobs on waking. Closing or refreshing loses the queue and unsaved work.
- **Custom input** starts with the JSON template or a plan exported from Results. Define acceptable final objective IDs before execution. Use `[null]` for silence or `[]` for unscored practice. Use a unique name, 1–200 events and fictional data. Custom or manually recorded tests never become independent held-out evidence.

## Grade the same run

1. Click **Export for teacher**. Completed replayable runs receive opaque IDs. The teacher file contains the transcript, observations, suggestions, phase, rating questions and return instructions. The expected answers, timing, engine identifiers, internal trace and verdict are excluded. Text and patch values remain visible. Check for sensitive information before sharing.
2. Immediately click **Export evidence** and keep that second file private. It preserves the mapping, replay traces, original results and any returned reviews. It excludes pending schedules and unfinished simulations.
3. Send only the teacher JSON for grading. A future reviewer can read it directly or import it with the following commands in this repository. The first produces the review form. Complete every item, supply a pseudonymous reviewer code and preserve the packet and item IDs. The second validates and emits the response without private host evidence.

```sh
node eval/lab/teacher.mjs packet.json > review.json
node eval/lab/teacher.mjs packet.json review.json > graded.json
```

4. In the original tab open **Teacher review → Load graded JSON**. After reopening, use **Results → Load evidence** first in the same build. The lab checks replay and packet IDs, rejects incomplete or duplicate reviews and shows feedback next to the automated outcome under Inspect. Export evidence again to save reviews. Imports check consistency, not authorship.
5. Keep machine grading and reviewer judgments separate. A reviewer familiar with these public cases can help diagnose failures but cannot supply an independent held-out assessment. DII stays unscored. See the [rubric and approval gates](../phase2/REVIEW.md).

The browser checks the active engine's replay. Run `npm run eval` for isolated cross-process replay and module parity. No packet, returned grade or guest record belongs in the public repository.
