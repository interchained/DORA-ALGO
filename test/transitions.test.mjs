import { test } from 'node:test';
import assert from 'node:assert/strict';
import { current, dispatch, createSession } from '../dist/engine.mjs';
const signals = [
  'done',
  'voicemail',
  'notready',
  'elsewhere',
  'busy',
  'complaint',
  'skeptic',
  'recovery_requested',
  'unknown',
  'booked',
  'price',
  'occasion',
  'ready',
  'timing',
  'new',
  'warm',
  'start',
  'continue',
];
const observe = (s, signal) => dispatch(s, { type: 'observe', signal });
const initial = createSession('matrix');
const ready = observe(initial, 'ready');
const paused = dispatch(ready, { type: 'suspend' });
const interrupted = observe(ready, 'price');
const deliver = (s) => dispatch(s, { type: 'used', token: current(s).token });
const cases = [
  [ready, ['observe', 'end', 'used', 'replace', 'suspend']],
  [deliver(ready), ['observe', 'end', 'suspend']],
  [deliver(initial), ['observe', 'end']],
  [paused, ['observe', 'end', 'resume', 'discard']],
  [interrupted, ['observe', 'end', 'used', 'replace', 'suspend', 'discard']],
  [deliver(interrupted), ['observe', 'end', 'resume', 'discard']],
  [observe(interrupted, 'done'), []],
];
test('transition matrix across foreground, awaiting, suspended, interrupted and closed states', () => {
  for (const [s, allowed] of cases) {
    const before = JSON.stringify(s);
    for (const type of [
      'observe',
      'end',
      'used',
      'replace',
      'suspend',
      'resume',
      'discard',
    ]) {
      const event =
        type === 'observe'
          ? { type, signal: 'continue' }
          : ['replace', 'used'].includes(type)
            ? { type, token: current(s)?.token ?? 'unavailable' }
            : { type };
      if (!allowed.includes(type)) assert.throws(() => dispatch(s, event));
      else {
        const next = dispatch(s, event);
        assert.equal(next.revision, s.revision + 1);
        assert.equal(!!current(next), next.phase === 'active');
      }
      assert.equal(JSON.stringify(s), before);
    }
  }
});
test('all ordered signal pairs follow documented precedence', () => {
  for (const [i, a] of signals.entries())
    for (const [j, b] of signals.entries()) {
      const s = observe(interrupted, [a, b]);
      assert.equal(s.signal, signals[Math.min(i, j)]);
      assert.deepEqual(s, observe(interrupted, [b, a]));
      if (Math.min(i, j) < 5) {
        assert.equal(s.suspended.length, 0);
        assert.ok(!s.queue.includes('booking'));
      }
    }
});
