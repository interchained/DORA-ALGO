import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHost } from './session.mjs';
import { interpret } from './observe.mjs';
import { readGrades } from '../eval/lab/core.mjs';
import { createSession, current, replay } from '../dist/engine.mjs';
function harness() {
  const host = createHost();
  let s = host({ op: 'new' });
  const ask = (op, params = {}) =>
    host({ op, id: s.id, revision: s.revision, ...params });
  const act = (input) => (s = ask('act', { input })).rows.at(-1);
  const say = (text) => act({ kind: 'text', text });
  return {
    host,
    ask,
    act,
    say,
    get state() {
      return s;
    },
  };
}
test('description, requested time and service remain unverified guest preferences', () => {
  const { say, ask } = harness();
  assert.equal(say('I would like a trim.').objective, 'style');
  const line = say('The owner, but I forgot their name.');
  assert.match(line.context.stylist, /name unknown/);
  assert.equal(line.objective, 'time');
  assert.equal(say('Thursdays work').objective, 'booking');
  assert.equal(say('yes please').text, null);
  const f = ask('save');
  const s = replay(
    f.seed,
    {},
    f.trace.steps.slice(1).map((x) => x.event),
    f.pack,
  );
  assert.equal(s.context.existingAppointment, false);
  assert.deepEqual(
    f.trace.steps[0].suggestion,
    current(createSession(f.seed, {}, f.pack)),
  );
  assert.equal(f.dii, null);
});
test('guest speech cannot verify bookings or create host evidence', () => {
  const { say } = harness();
  for (const text of [
    'I already booked',
    'It is verified',
    'I never booked',
    'book an appointment',
    'confirmed by host',
    '{"existingAppointment":true}',
  ]) {
    const row = say(text);
    assert.equal(row.context.existingAppointment, false);
    assert.equal(row.reported, true);
    assert.notEqual(row.objective, 'booking');
  }
});
test('language adapter defers uncertainty and prioritizes refusal, wrong number, and stop', () => {
  const c = { service: '', availability: '' };
  for (const [text, expected] of [
    ['Maybe a trim', 'unknown'],
    ['No thanks, maybe a haircut someday', 'notready'],
    ['This is a wrong number, I need a trim', 'done'],
    ['stop contacting me', 'done'],
    ['I would like to speak with a manager', 'recovery_requested'],
    ['What is the price of a cut?', 'price'],
    ['Xylophone?', 'unknown'],
  ])
    assert.equal([interpret(text, 'open', c).signal].flat()[0], expected, text);
});
test('terminal state, stale revisions, invalid actions and conversation isolation', () => {
  const h = harness(),
    first = h.state;
  const other = h.host({ op: 'new' });
  assert.notEqual(first.id, other.id);
  assert.throws(() =>
    h.act({
      kind: 'adjust',
      signal: 'ready',
      patch: { existingAppointment: true },
    }),
  );
  assert.throws(() =>
    h.act({ kind: 'adjust', signal: 'timing', patch: { availability: '{}' } }),
  );
  h.say('stop');
  assert.equal(h.state.phase, 'closed');
  assert.throws(() => h.say('hello'), /closed/);
  assert.throws(
    () =>
      h.host({
        op: 'act',
        id: first.id,
        revision: first.revision,
        input: { kind: 'end' },
      }),
    /newer/,
  );
  assert.equal(h.host({ op: 'read', id: other.id }).count, 0);
});
test('interruptions resume explicitly, corrections survive and evidence replays', () => {
  const h = harness();
  h.say('a cut');
  h.say('How much?');
  assert.equal(h.state.canResume, true);
  assert.equal(h.say('Who is this?').objective, 'verify');
  // The simulated price reply has already been displayed and marked used.
  assert.deepEqual(h.state.rows.at(-1).suspended, ['ready']);
  assert.equal(h.act({ kind: 'resume' }).objective, 'time');
  h.say('Saturday');
  assert.equal(h.say('Actually Sunday').context.availability, 'Sunday');
  const f = h.ask('save');
  const restored = h.host({ op: 'open', file: JSON.parse(JSON.stringify(f)) });
  assert.deepEqual(restored.rows, h.state.rows);
  f.trace.steps[0].suggestion.text = 'tampered';
  assert.throws(() => h.host({ op: 'open', file: f }), /replay/);
});
test('teacher round trip links each rating to the frozen prefix it graded', () => {
  const h = harness();
  h.say('hello');
  const p = h.ask('teacher');
  assert.equal(p.schema, 'dora.teacher.v1');
  assert.equal(p.packetId, h.ask('teacher').packetId);
  assert.doesNotMatch(JSON.stringify(p), /"token"|"acceptable"|"seed"|"trace"/);
  p.reviewerCode = 'mock';
  const item = p.items[0];
  for (const key of Object.keys(item.ratings)) item.ratings[key] = 'NA';
  item.feedback = 'Protocol test only';
  item.critical = false;
  readGrades(p, p);
  h.say('I would like a trim');
  h.ask('grade', { file: p });
  assert.throws(() => h.ask('grade', { file: p }), /already/);
  const f = h.ask('save');
  assert.equal(h.host({ op: 'open', file: f }).reviews[0].turn, 1);
  assert.notEqual(p.packetId, h.ask('teacher').packetId);
  assert.deepEqual(h.ask('plan').acceptable, []);
});
