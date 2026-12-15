import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  createSession,
  dispatch,
  current,
  exportRecord,
} from '../dist/engine.mjs';
const start = () => createSession('test');
const observe = (s, signal, patch) =>
  dispatch(s, { type: 'observe', signal, patch });
test('reports prevent duplicates without verification', () => {
  const s = observe(start(), 'booked');
  assert.equal(exportRecord(s).appointmentReported, true);
  assert.equal(s.context.existingAppointment, false);
  assert.deepEqual(observe(s, 'ready').queue, ['booked']);
  assert.equal(
    observe(s, 'continue', { existingAppointment: true }).context
      .existingAppointment,
    true,
  );
  assert.equal(
    current(observe(s, 'ready', { existingAppointment: false })).objective,
    'service',
  );
});
test('cross-session and malformed events fail closed', () => {
  for (const type of ['used', 'replace'])
    assert.throws(() =>
      dispatch(start(), { type, token: current(createSession('other')).token }),
    );
  for (const event of [
    { type: 'end', extra: true },
    Object.create({ type: 'end' }),
    { type: 'observe', signal: 'ready', patch: new Date() },
  ])
    assert.throws(() => dispatch(start(), event));
});
