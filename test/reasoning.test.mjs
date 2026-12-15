import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as esm from '../dist/engine.mjs';
import cjs from '../dist/engine.cjs';
const { createSession, dispatch, current, exportRecord } = esm;
const start = () => createSession('trial');
const observe = (s, signal, patch) =>
  dispatch(s, { type: 'observe', signal, patch });
const act = (s, type) => dispatch(s, { type });
const use = (s) => dispatch(s, { type: 'used', token: current(s).token });
test('nested interruptions resume in order against fresh facts', () => {
  let s = observe(observe(observe(start(), 'ready'), 'price'), 'skeptic', {
    service: 'Cut',
  });
  assert.deepEqual(s.suspended, ['ready', 'price']);
  assert.throws(() => act(s, 'resume'));
  s = act(use(s), 'resume');
  assert.equal(current(s).objective, 'price');
  s = act(use(s), 'resume');
  assert.equal(current(s).objective, 'style');
  assert.deepEqual(exportRecord(s).decision.suppressed, ['service']);
});
test('suspend, correct facts, resume, discard', () => {
  let s = act(observe(start(), 'ready'), 'suspend');
  assert.equal(current(s), null);
  assert.throws(() => act(s, 'suspend'));
  s = observe(s, 'continue', { existingAppointment: true });
  assert.equal(current(act(s, 'resume')).objective, 'booked');
  assert.throws(() => act(act(s, 'discard'), 'resume'));
});
test('delivery, evidence and retraction are independent', () => {
  let s = use(observe(start(), 'ready'));
  assert.deepEqual(s.achieved, []);
  assert.equal(current(observe(s, 'ready')).objective, 'style');
  s = observe(s, 'continue', { service: 'Color' });
  assert.deepEqual(s.achieved, ['service']);
  s = observe(s, 'continue', { service: '' });
  assert.equal(current(s).objective, 'service');
  assert.equal(s.history.length, 1);
});
for (const stop of ['done', 'busy', 'elsewhere', 'notready', 'voicemail']) {
  test(stop + ' clears booking intent regardless of order', () => {
    const s = observe(observe(start(), 'ready'), 'price');
    const a = observe(s, ['ready', stop]),
      b = observe(s, [stop, 'ready']);
    assert.deepEqual(a, b);
    assert.deepEqual(a.suspended, []);
    assert.ok(!a.queue.includes('booking'));
    assert.throws(() => act(a, 'resume'));
  });
}
test('unknown pauses and price defers booking', () => {
  assert.equal(current(observe(start(), ['unknown', 'ready'])), null);
  assert.equal(
    current(act(use(observe(start(), ['ready', 'price'])), 'resume')).objective,
    'service',
  );
});
test('terminal states reject every event', () => {
  for (const s of [
    act(start(), 'end'),
    observe(start(), 'done'),
    use(observe(start(), 'voicemail')),
  ]) {
    for (const type of [
      'used',
      'replace',
      'end',
      'observe',
      'resume',
      'discard',
      'suspend',
    ]) {
      assert.throws(() => dispatch(s, { type }), /closed/);
    }
  }
});
test('identity and wording are isolated, escaped literally and replayable', () => {
  const pack = {
    businessName: 'A$&B',
    wording: { open: ['Hi{guest} from {{businessName}}'] },
  };
  const s = createSession('a', { guest: 'Lee' }, pack);
  pack.wording.open[0] = 'changed';
  assert.equal(current(s).text, 'Hi, Lee from A$&B');
  assert.deepEqual(esm.replay('a', { guest: 'Lee' }, [], s.pack), s);
  for (const bad of [
    { who: 'me' },
    { hostName: '{bad}' },
    { wording: { open: ['{{oops}}'] } },
    { wording: { open: ['x', 'x'] } },
    { wording: { open: [] } },
  ])
    assert.throws(() => createSession('s', {}, bad));
});
test('invalid signals, extra fields, unavailable tokens and unsupported snapshots fail', () => {
  for (const x of [null, [], ['ready', 'invalid'], ['ready', undefined], {}])
    assert.throws(() => observe(start(), x));
  for (const type of ['replace', 'used'])
    assert.throws(() =>
      dispatch(use(start()), { type, token: current(start()).token }),
    );
  assert.throws(() => dispatch(start(), { type: 'resume', patch: {} }));
  assert.throws(() => current({ ...start(), version: '1.0.0' }));
  assert.throws(() => esm.replay('s', {}, Array(2)));
});
test('both formats replay every prefix of 32 scripted sessions', () => {
  for (let i = 0; i < 32; i++) {
    const seed = 'trial-' + i,
      events = [];
    let s = createSession(seed);
    for (const x of [
      'ready',
      'replace',
      'used',
      'price',
      'skeptic',
      'used',
      'resume',
      'used',
      'resume',
      'continue',
      'used',
      'done',
    ]) {
      const e = ['replace', 'used'].includes(x)
        ? { type: x, token: current(s).token }
        : x === 'resume'
          ? { type: x }
          : { type: 'observe', signal: x };
      events.push(e);
      s = dispatch(s, e);
      for (const api of [esm, cjs]) {
        const replayed = api.replay(
          seed,
          {},
          JSON.parse(JSON.stringify(events)),
        );
        assert.deepEqual(replayed, s);
        assert.deepEqual(api.current(replayed), current(s));
        assert.deepEqual(api.exportRecord(replayed), exportRecord(s));
      }
    }
  }
});
test('returned state and evidence have independent history and pack data', () => {
  const s = use(createSession('id', {}, { wording: { open: ['Hello'] } }));
  const next = observe(s, 'ready');
  next.pack.wording.open[0] = 'edited';
  next.history[0].script.text = 'edited';
  const record = exportRecord(s);
  record.operatorMarkedScripts[0].script.text = 'edited';
  assert.equal(s.history[0].script.text, 'Hello');
  assert.equal(s.pack.wording.open[0], 'Hello');
});
test('a fresh report after correction can be acknowledged again', () => {
  const s = use(observe(start(), 'booked'));
  const clear = observe(s, 'continue', { existingAppointment: false });
  assert.equal(current(clear), null);
  assert.equal(current(observe(clear, 'booked')).objective, 'booked');
});
