import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  createSession,
  dispatch,
  current,
  traceReplay,
} from '../dist/engine.mjs';
const start = (context = {}) => createSession('discovery', context);
const observe = (s, signal, patch = {}) =>
  dispatch(s, { type: 'observe', signal, patch });
const use = (s) => dispatch(s, { type: 'used', token: current(s).token });
const objective = (s) => current(s)?.objective ?? null;
const complete = {
  service: 'Highlights',
  stylist: 'No preference',
  availability: 'Friday',
};

test('a supplied time keeps the unresolved stylist preference ahead of booking', () => {
  const first = observe(start(), 'ready', { service: 'Cut' });
  const timed = observe(first, 'timing', { availability: 'Monday' });
  assert.equal(objective(timed), 'style');
  assert.equal(
    objective(observe(use(timed), 'continue', { stylist: 'No preference' })),
    'booking',
  );
});
test('all combinations of service, stylist and timing respect the current question and facts', () => {
  for (let mask = 0; mask < 8; mask++) {
    const facts = Object.fromEntries(
      Object.entries(complete).filter((_, i) => mask & (1 << i)),
    );
    const timing = observe(start(), 'timing', facts);
    assert.equal(
      objective(timing),
      !facts.availability
        ? 'time'
        : !facts.service
          ? 'service'
          : !facts.stylist
            ? 'style'
            : 'booking',
    );
    const ready = observe(start(), 'ready', facts);
    assert.equal(
      objective(ready),
      !facts.service
        ? 'service'
        : !facts.stylist
          ? 'style'
          : !facts.availability
            ? 'time'
            : 'booking',
    );
  }
});
test('delivery without an answer never silently authorizes the booking offer', () => {
  for (const field of Object.keys(complete)) {
    const facts = { ...complete, [field]: '' };
    for (const signal of ['ready', 'timing']) {
      const asked = observe(start(), signal, facts);
      const waiting = observe(use(asked), 'continue');
      assert.equal(current(waiting), null);
      assert.deepEqual(waiting.queue, []);
      assert.equal(waiting.reasons.booking, 'missing-details');
      const answered = observe(waiting, 'continue', {
        [field]: complete[field],
      });
      assert.equal(objective(answered), 'booking');
    }
  }
});
test('interruptions, corrections and verified appointments replan a timing request', () => {
  const s = observe(start(complete), 'timing');
  const detour = observe(s, 'price', { stylist: '' });
  const resumed = dispatch(use(detour), { type: 'resume' });
  assert.equal(objective(resumed), 'style');
  assert.equal(
    objective(observe(resumed, 'continue', { existingAppointment: true })),
    'booked',
  );
  assert.equal(
    objective(observe(observe(start(), 'booked'), 'timing', complete)),
    'booked',
  );
});
test('refusal leads only to a close, regardless of contact status or compound booking interest', () => {
  for (const signal of ['notready', 'elsewhere']) {
    for (const concierge of ['unknown', 'known', 'declined', 'provided']) {
      for (const input of [signal, ['ready', signal], [signal, 'timing']]) {
        const s = observe(observe(start({ concierge }), 'ready'), input);
        assert.equal(objective(s), signal);
        const acknowledgment = { type: 'used', token: current(s).token };
        const next = observe(dispatch(s, acknowledgment), 'continue');
        assert.deepEqual(next.queue, ['close']);
        assert.equal(next.context.concierge, concierge);
        assert.equal(use(next).phase, 'closed');
        const audit = traceReplay('discovery', { concierge }, [
          { type: 'observe', signal: 'ready' },
          { type: 'observe', signal: input },
          acknowledgment,
          { type: 'observe', signal: 'continue' },
        ]);
        assert.equal(audit.steps.at(-1).suggestion.objective, 'close');
      }
    }
  }
});
test('after refusal a new ready observation can start discovery, but a detour cannot restore the old offer', () => {
  const s = observe(observe(start(complete), 'ready'), 'notready');
  const interrupted = observe(use(s), 'skeptic');
  const resumed = dispatch(use(interrupted), { type: 'resume' });
  assert.deepEqual(resumed.queue, ['close']);
  assert.equal(objective(observe(resumed, 'ready')), 'booking');
});
