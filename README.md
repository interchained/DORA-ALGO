# DORA — Concierge Engine

Version 1.1.0 | Interchained | compiled ES2022 ESM and CommonJS

Public edition. © INTERCHAINED LLC — GPLv3 (see LICENSE).

## Run DORA Talk on your computer

Download the [repository ZIP](https://github.com/interchained/DORA-ALGO/archive/refs/heads/main.zip) and extract it. With Node.js 22 or 24 installed, double-click **Start DORA.cmd** on Windows or run `node local/dora.mjs start` and open [DORA Talk](http://127.0.0.1:43117/). Finish with **Stop DORA.cmd** or `node local/dora.mjs stop`. The basic JSON store needs no npm install.

For thread history and **Time travel**, stop any older daemon and launch **Start DORA with NEDB.cmd**. The first run installs a pinned, optional native package. Preview an exact checkpoint or instant, branch to another chat, or restore a version while keeping every later turn. See [thread memory and time travel](local/README.md#thread-memory).

[Local server, terminal and API guide](local/README.md) · [Standalone evaluation lab](DORA-Eval-Lab.html)

DORA Talk is an optional host. It saves unencrypted simulation records under your home folder. Use fictional data. In Talk, **Auto mark used** records the previous simulated line when the guest replies. Manual delivery remains available. Ordinary guest text is a note. Select an observation and provide only the facts you heard. Try **Ready** with Service set to **Cut**.

## Engine

Read [DORA-SPEC.md](DORA-SPEC.md) for transition rules, appointment evidence, migration and performance measurements. Configure and review the wording pack before use. The generic defaults assume a salon owner speaking on a direct line.

This is a pure, synchronous conversational reasoning library. No UI, network, database, CRM adapter, speech recognition, LLM, outreach policy, contact permissions or API keys. The host application owns those concerns and all external effects. The host can override the built-in wording per session.

See the [engineering roadmap](ROADMAP.md) for acceptance criteria and open work.

## Evaluation

Download [DORA-Eval-Lab.html](DORA-Eval-Lab.html) and open it locally to run manual, semi-automatic and scheduled simulations. [Testing and teacher handoff](eval/lab/README.md) explains how to export the blind packet, preserve private evidence and import grades.

In a Git checkout, run `npm run test:eval` and `npm run eval` after the build and engine tests. The [evaluation protocol](eval/SPEC.md) and [reference result](eval/reports/1.1.0-da9cca1.json) separate engineering checks from release approval. The public scenarios contain synthetic conversations.

The [Phase II results](eval/phase2/FINDINGS.md) preserve two missed decisions and the corrected run. Run `npm run test:phase2` to check the frozen public challenges on the current distribution. For in-flight sessions pin the exact artifact, since the planner changed within the 1.1 branch.

## Integration

Import from `dist/engine.mjs` (ES modules) or use `require('./dist/engine.cjs')` (CommonJS). The TypeScript contract is `dist/engine.d.ts`. The host may also install the supplied npm tarball locally. Runtime dependencies: none. A modern ES2022 runtime is required.

```js
import { createSession, current, dispatch, exportRecord, replay, catalog }
  from './dist/engine.mjs';

let state = createSession('opaque-stable-session-id', {
  guest: 'Jennifer', familiarity: 'cohost', concierge: 'unknown'
}, {
  hostName: 'Taylor', cohostName: 'Sam', businessName: 'Example Studio',
  conciergeNumber: '555-0100'
});
let suggestion = current(state); // initial opening
state = dispatch(state, { type: 'used', token: suggestion.token });
// Observe the actual response via operator UI or host classifier.
state = dispatch(state, { type: 'observe', signal: 'new' });
suggestion = current(state); // bridge through your co-host
state = dispatch(state, { type: 'replace', token: suggestion.token });
suggestion = current(state); // alternative wording; same objective
state = dispatch(state, { type: 'used', token: suggestion.token });
state = dispatch(state, { type: 'observe', signal: 'ready',
  patch: { service: 'Highlights', stylist: 'Alex' } });
suggestion = current(state); // establish timing
console.log(suggestion.text, state.queue);
console.log(exportRecord(state)); // data only, no writes
```

## Public contract

- `createSession(seed, context?, pack?)`: initialize immutable-by-convention serializable state. Use a stable opaque unique session ID, not a guest's personal information.
- `current(state)`: return the active script, its reasoning objective, reason, variant/cycle, and revision token; null when awaiting a response or closed.
- `dispatch(state, event)`: returns a new state without mutating the input. `observe` supplies a typed guest signal and optional factual context patch; new signals rebuild the objective queue. `continue` reevaluates the foreground. Use `suspend` to save unfinished work, `resume` to replan the latest saved intent once the foreground queue is empty, or `discard` to drop the saved intent. `replace` rotates wording for the active objective only. `used` records delivery and waits for another observation; it does not imply guest agreement or a booking. `end` closes the session. Use the token from the latest `current` result with `replace`/`used`. Tokens are revision guards within a session, not authentication credentials.
- `replay(seed, context, events, pack?)`: reconstruct state deterministically from an event stream. The host must persist the original seed/context/events/pack and engine version for exact replay.
- `traceReplay(seed, context, events, pack?)` reconstructs the evidence behind each decision. See the [audit example](DORA-SPEC.md#reconstructing-a-decision).
- `catalog(pack?)`: lists all objectives and variant counts.
- `exportRecord(state)`: produces a serializable snapshot for host integration, not a CRM write or booking confirmation.

The host must supply trustworthy observations. It owns eligibility, compliance, termination policy, persistence, identity matching, actual booking verification and rendering. Never treat a suggested script or delivered wording as proof that a guest answered or accepted anything. A `completed` entry records an objective delivered by the operator, not guest comprehension. Session state is not a security boundary.

## Deterministic behavior

The planner routes observed signals to ordered objectives, suppresses redundant discovery using known facts, and interrupts the previous queue when a new signal arrives. Within an objective, a stable seed selects the starting variant; each replacement advances through the Cartesian product of compatible phrase sets. All variants within each objective are distinct before wrap. There are 21 objectives and 173 wording variants in total. This is finite compositional generation, not open-ended semantic inference; no cross-session uniqueness guarantee is made. Natural-language guest responses need to be classified by the host/operator. The library does not automatically listen or classify.

## Build and verify

The distribution is already compiled. For a rebuild, install TypeScript 5.8.3 (dev-only) or make it available on PATH, then run `npm run build`. Run `npm test` using Node.js 22 or compatible runtime. See `test-results.txt` for the verified test run. Tests cover routing, familiarity, fact suppression, queue interruption, full per-objective rotation, replay, state immutability and module parity. No finished-app integration or browser bundler test has been performed.
