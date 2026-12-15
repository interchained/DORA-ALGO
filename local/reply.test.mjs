import test from 'node:test';
import assert from 'node:assert/strict';
import { createHost, memoryStore } from './session.mjs';
import { traceReplay } from '../dist/engine.mjs';

function chat(store) {
  const host = createHost(store);
  let session = host({ op: 'new' });
  const request = (op, input) =>
    host({ op, id: session.id, revision: session.revision, input });
  const advance = (op, input) => (session = request(op, input)).rows.at(-1);
  return {
    get view() {
      return session;
    },
    host,
    request,
    reply: (text, signal, patch) =>
      advance('reply', { kind: 'text', text, signal, patch }),
    answer: (field, text) => advance('reply', { kind: 'answer', field, text }),
    act: (input) => advance('act', input),
    save: () => request('save'),
  };
}

test('a series of warm replies advances through the script and preserves each simulated delivery', () => {
  const t = chat();
  const original = t.view.rows.at(-1);
  const first = t.reply('Hello', 'warm');
  const second = t.reply('Good to hear from you', 'warm');
  const third = t.reply('Tell me more', 'warm');
  assert.deepEqual(
    [first, second, third].map((r) => r.objective),
    ['reconnect', 'concierge', 'discover'],
  );
  const f = t.save();
  assert.deepEqual(
    f.events.map((e) => e.type),
    ['used', 'observe', 'used', 'observe', 'used', 'observe'],
  );
  assert.deepEqual(f.trace, traceReplay(f.seed, f.initial, f.events, f.pack));
  assert.equal(t.view.revision, 6);
  assert.deepEqual(t.host({ op: 'open', file: f }).rows, t.view.rows);
  const packet = t.request('teacher').items[0].transcript;
  assert.deepEqual(
    packet.filter((x) => x.action === 'used').map((x) => x.delivered),
    [original.text, first.text, second.text],
  );
  assert.equal(packet.at(-1).recommendation.objective, 'discover');
  assert.deepEqual(
    t.request('plan').events.map((e) => e.type || e.signal),
    ['used', 'warm', 'used', 'warm', 'used', 'warm'],
  );
});
test('replacement, manual delivery and explicit facts never trigger a second use', () => {
  const t = chat();
  t.act({ kind: 'replace' });
  const changed = t.view.rows.at(-1);
  assert.deepEqual(
    t.save().events.map((e) => e.type),
    ['replace'],
  );
  const row = t.reply('hello', 'warm');
  assert.equal(
    t.save().events[1].token,
    t.save().trace.steps[1].suggestion.token,
  );
  assert.equal(
    t.request('teacher').items[0].transcript[1].delivered,
    changed.text,
  );
  assert.equal(
    t.act({ kind: 'text', text: 'another note', signal: 'warm' }).text,
    row.text,
  );
  t.act({ kind: 'used' });
  assert.equal(t.reply('Okay', 'warm').objective, 'concierge');
  assert.deepEqual(
    t.save().events.map((e) => e.type),
    ['replace', 'used', 'observe', 'observe', 'used', 'observe'],
  );
});
test('answers resolve against the displayed question, including after an unknown note', () => {
  const t = chat();
  t.reply('hello', 'warm');
  assert.equal(
    t.reply('Can we look at a visit?', 'ready').objective,
    'service',
  );
  assert.equal(t.answer('service', 'Cut').objective, 'style');
  const note = t.reply('the owner');
  assert.equal(note.signal, 'unknown');
  assert.equal(note.context.stylist, '');
  assert.equal(note.text, null);
  const q = t.request('reply', {
    kind: 'answer',
    field: 'stylist',
    fromTurn: note.revision,
  });
  assert.equal(q.rows.at(-1).objective, 'time');
  assert.equal(q.rows.at(-1).context.stylist, 'the owner');
  const b = t.host({
    op: 'reply',
    id: q.id,
    revision: q.revision,
    input: { kind: 'answer', field: 'availability', text: 'Fridays' },
  });
  assert.equal(b.rows.at(-1).objective, 'booking');
  assert.equal(b.rows.at(-1).context.existingAppointment, false);
  assert.equal(b.rows.filter((r) => r.input.text === 'the owner').length, 1);
});
test('invalid and stale replies never leave just a used event behind', () => {
  const store = memoryStore();
  let writes = 0,
    fail = false;
  const t = chat({
    ...store,
    write(id, f) {
      if (fail) throw Error('write failed');
      writes++;
      store.write(id, f);
    },
  });
  const initial = t.save();
  assert.throws(() => t.reply('Invalid', 'ready', { service: '{}' }));
  assert.throws(() => t.request('reply', { kind: 'used' }));
  assert.throws(() => t.reply('   '));
  assert.throws(() => t.answer('availability', 'Friday'));
  fail = true;
  assert.throws(() => t.reply('Hello', 'warm'), /write failed/);
  assert.deepEqual(t.save(), initial);
  fail = false;
  t.reply('Hello', 'warm');
  assert.throws(
    () =>
      t.host({
        op: 'reply',
        id: t.view.id,
        revision: 0,
        input: { kind: 'text', text: 'Hello', signal: 'warm' },
      }),
    /newer/,
  );
  assert.equal(writes, 2);
  assert.equal(t.save().events.length, 2);
});
test('terminal deliveries never swallow an incoming observation or reopen a closed chat', () => {
  const t = chat();
  t.reply('Now', 'ready');
  assert.equal(t.reply('No', 'notready').objective, 'notready');
  assert.equal(t.reply('Thanks', 'continue').objective, 'close');
  assert.equal(t.reply('One more question', 'price').objective, 'price');
  assert.equal(t.reply('Voicemail', 'voicemail').objective, 'voicemail');
  assert.equal(t.reply('End', 'done').phase, 'closed');
  assert.throws(() => t.reply('New', 'warm'), /closed/i);
  assert.equal(t.save().events.filter((e) => e.type === 'used').length, 4);
});
