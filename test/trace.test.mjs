import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as esm from '../dist/engine.mjs';
import cjs from '../dist/engine.cjs';
const obs = (signal, patch = {}) => ({ type: 'observe', signal, patch });
test('audit distinguishes defaults, reports, verification and corrections', () => {
  const events = [
    obs('ready', { service: 'Cut' }),
    obs(['ready', 'booked']),
    obs('ready'),
    obs('continue', { existingAppointment: true }),
    obs('continue', { existingAppointment: false, service: '' }),
  ];
  const trace = esm.traceReplay('audit', { guest: 'Guest' }, events);
  const [initial, known, report, blocked, verified, corrected] = trace.steps;
  assert.deepEqual(initial.sources, { guest: 0 });
  assert.equal(known.suppression.service, 'known');
  assert.equal(report.reportRevision, 2);
  assert.equal(blocked.suppression.booking, 'reported-appointment');
  assert.equal(verified.suppression.booking, 'verified-appointment');
  assert.equal(verified.sources.existingAppointment, 4);
  assert.equal(corrected.reportRevision, null);
  assert.equal(corrected.sources.service, 5);
  assert.equal(corrected.suggestion.objective, 'service');
  events[0].patch.service = 'changed';
  assert.equal(known.event.patch.service, 'Cut');
});
test('serialized evidence reconstructs every decision across formats', () => {
  const pack = { hostName: 'Sam' },
    seed = 'trace',
    context = { concierge: 'declined' };
  const events = [obs('warm'), obs('price'), obs('skeptic')];
  for (const type of [
    'replace',
    'used',
    'resume',
    'used',
    'resume',
    'used',
    'observe',
    'end',
  ]) {
    const s = esm.replay(seed, context, events, pack);
    events.push(
      type === 'observe'
        ? obs('continue')
        : ['replace', 'used'].includes(type)
          ? { type, token: esm.current(s).token }
          : { type },
    );
  }
  const trace = JSON.parse(
    JSON.stringify(esm.traceReplay(seed, context, events, pack)),
  );
  const stream = trace.steps.slice(1).map((x) => x.event);
  assert.deepEqual(
    cjs.traceReplay(
      trace.inputs.seed,
      trace.inputs.context,
      stream,
      trace.inputs.pack,
    ),
    trace,
  );
  for (const step of trace.steps) {
    const s = cjs.replay(seed, context, stream.slice(0, step.revision), pack);
    assert.deepEqual(cjs.current(s), step.suggestion);
    assert.deepEqual(s.queue, step.queue);
  }
  assert.equal(trace.steps.at(-2).suppression.reconnect, 'delivered');
  assert.equal(trace.steps.at(-2).suppression.concierge, 'declined');
});
