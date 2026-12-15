# DORA 1.1 · operator contract

Interchained's reference implementation is Concierge Engine. The same version, seed, initial context, pack and ordered events must produce the same state and suggestion. Core execution is synchronous and offline with zero runtime dependencies. The host classifies speech, verifies facts, approves wording, controls contact permissions, persists records and performs every external action. No automatic communication, scheduling, clock, model, storage, or consent inference belongs in the engine.

## Transition rules

A new session starts active with an opening. Active exposes one suggestion. Awaiting exposes none, even when the queue has remaining work. Closed is terminal and rejects all events. Invalid transitions throw without changing the input.

| Event | Allowed while open | Result |
| --- | --- | --- |
| observe | Active or awaiting | Apply one patch and resolve signals. Replan into active or awaiting. Done closes. |
| replace | Active with matching token | Rotate the current objective, preserving history and facts. |
| used | Active with matching token | Record delivery and await observation. Close and voicemail deliveries terminate. |
| suspend | Nonempty queue | Save current intent, clear queue and await. |
| resume | Empty queue and saved intent | Pop the newest intent and plan again against current facts. |
| discard | Saved intent | Drop the newest saved intent without changing the foreground. |
| end | Active or awaiting | Clear pending work and close. |

Every accepted event increments the revision. Re-read the token after every event. Use a unique opaque seed per conversation. Tokens contain the seed and rendered text. Protect them like conversation records. They provide stale-action detection only. Hosts must serialize competing updates and trust only states they produced or replayed.

### Timing and refusal

Timing prioritizes the time question. It keeps service and stylist discovery ahead of a booking offer, skipping known facts and previously delivered questions. If a guest supplies a time and service without a stylist preference, ask about the stylist. A booking offer becomes actionable only after service, stylist and availability are populated. An explicit flexible preference may be recorded as such. Omit unknown answers. Do not fill them with a default. When every outstanding question has been delivered but a fact is still missing, the engine waits and records `missing-details` for booking. An observation with the missing facts can reopen the plan. A reported or verified appointment still takes precedence.

A `notready` or `elsewhere` acknowledgment leaves only a close. Continuing never inserts an unsolicited concierge introduction into that plan. This says nothing about the guest's channel preference. A later explicit `ready` can initiate a new plan. A stop still closes immediately.

This changes routing within the unreleased 1.1 branch. Pin the exact artifact digest as well as the version for replay. Keep sessions started on earlier builds on their original artifact. Do not reuse a previous build's pending queue.

### Choosing a plan

An observation accepts a single signal or an array of one to 19 signals. Duplicate entries collapse. The first present signal in the following priority order wins regardless of input order.

1. done, voicemail, notready, elsewhere, busy
2. complaint, skeptic, recovery_requested, unknown
3. booked, price, occasion, ready, timing, new, warm, start, continue

Continue reevaluates the foreground. Price, skepticism, complaint, occasion, recovery requests and ambiguity can interrupt unfinished work after the opening. Unknown yields no suggestion. An interruption paired with ready or timing saves that booking intent in place of older work, except when unknown wins. Other new plans supersede saved work. A saved intent occurs at most once. Resume requires explicit operator action. A rejection or disengagement clears pending booking work. A later independent ready observation can start a new plan. Use done for immediate termination.

For example, ready → price → skeptic saves ready and price. Deliver verification, resume price, deliver pricing guidance, then resume ready. If the host supplied a service during the interruption, the next discovery question skips service. If the host verified an appointment, booking discovery gives way to appointment support.

## Evidence and corrections

- The booked signal records a report even when another signal wins. It suppresses duplicate discovery without establishing a verified appointment. Only the host sets existingAppointment. Explicit false retracts a report even on the same turn. Omit this field when verification is unavailable.
- History records deliveries. Completed suppresses repeated prompts until relevant facts change or a new price or complaint episode begins. Achieved reflects service, stylist, availability, known/provided concierge access and verified booking facts only. Declining access suppresses that offer without counting it as achieved. Clear stale strings with an empty string. Correct connected facts together.
- The export adds appointmentReported and a decision snapshot containing revision, normalized observations, foreground intent, suspended intents, achieved and suppressed objectives. This snapshot describes the latest plan. Retain the original event stream for a full audit. No outcome, consent or actual revenue follows from script delivery.

### Reconstructing a decision

Call `traceReplay(seed, context, events, pack)` for an audit on demand. It returns `dora.trace.v1` with engine version, original inputs and a step for initialization plus each accepted event. Each step includes the input event, normalized state facts, last observations, foreground intent, stack, queue, suppression reasons and current suggestion. A missing suggestion means the host must check the phase.

```js
import { traceReplay } from './dist/engine.mjs';
const audit = traceReplay('opaque-session', {}, [
  { type: 'observe', signal: 'booked' },
  { type: 'observe', signal: 'ready' },
  { type: 'observe', signal: 'continue', patch: { existingAppointment: true } }
]);
console.log(audit.steps[2].suppression.booking); // reported-appointment
console.log(audit.steps[3].suppression.booking); // verified-appointment
console.log(audit.steps[3].sources.existingAppointment); // 3
```

Field sources index the last supplying revision. Zero means initial context, an absent key means a default. reportRevision is null after retraction. An explicit false can mean a correction, while the default false supplies no verification. Suppression records the reason at planning time. Delivered in a trace lists prompts currently excluded as delivered. Use the event stream to count all historical deliveries. Store these traces as sensitive data. The API records what the host supplied and cannot authenticate the source or verify a real appointment.

## Wording and compatibility

Supply hostName, businessName, cohostName and conciergeNumber in the optional pack. The wording field maps objective IDs to 1–100 complete alternative lines. For example, use `{wording: {open: ['Hello{guest}, this is {{hostName}} from {{businessName}}.']}}`. Guest adds comma and name when present. Identity fields use double braces. Unknown placeholders, control characters and duplicate rendered alternatives fail validation. Rotate using replace. The host must review factual claims and permissions for every configured variant. A different industry should override all salon-specific lines. The objective vocabulary remains salon-oriented.

The package name, entry points, single-signal forms and record schema remain available. New fields are additive. Previously ignored extra event fields and brace-bearing context strings are rejected. Wording, token format, booking semantics and resumed history attribution changed. Retain the exact old engine for in-flight sessions and historic replay. Never relabel old state or import a legacy booked flag as verified without checking the source. Begin new sessions on 1.1. No automatic migration.

## Local verification

Run `npm ci --ignore-scripts`, remove dist, then run `npm run build`, `npm test` and `npm run bench`. The recorded clean run used TypeScript 5.8.3, Node 24.24.0, Linux x64 on a virtual AMD EPYC 9V74. Each column reports warm p95 in ms for 5,000 individual calls after 1,000 warmups on the same ready state. Histories alternate price and complaint deliveries. Used includes fetching the token.

| Delivered scripts | Observe price | Used | Current |
| ---: | ---: | ---: | ---: |
| 0 | 0.0050 | 0.0056 | 0.0007 |
| 10 | 0.0061 | 0.0057 | 0.0018 |
| 50 | 0.0067 | 0.0070 | 0.0012 |

These are synthetic measurements. Copy cost grows with history and pack size. No live CRM, held-out conversation evaluation or universal latency guarantee is implied. The regression suite checks 173 default variants for unresolved braces and 32 seeds × 12 event prefixes in each module format. Human review of factual support remains separate.
