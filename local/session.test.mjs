import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createHost } from './session.mjs';
import { diskStore } from './storage.mjs';
import { literal } from './observe.mjs';
import { readGrades } from '../eval/lab/core.mjs';
import {
  createSession,
  current,
  replay,
  traceReplay,
} from '../dist/engine.mjs';
function harness(store) {
  const host = createHost(store);
  let s = host({ op: 'new' });
  const ask = (op, params = {}) =>
    host({ op, id: s.id, revision: s.revision, ...params });
  const act = (input) => (s = ask('act', { input })).rows.at(-1);
  const say = (text, signal, patch) =>
    act({ kind: 'text', text, signal, patch });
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
test('plain text is a note and only exact IDs are literal commands', () => {
  for (const text of [
    'I want a haircut',
    'My stylist owns the salon',
    'once on a Tuesday',
    'I think I have a booking',
    'Booked?',
    'please never call',
    'yes',
    'my name is Pat',
    'not ready',
    'today',
  ]) {
    const h = harness(),
      row = h.say(text);
    assert.equal(row.signal, 'unknown');
    assert.equal(row.text, null);
    assert.deepEqual(row.patch, {});
    assert.equal(row.reported, false);
  }
  assert.equal(literal(' READY '), 'ready');
  assert.equal(literal('notready'), 'notready');
  assert.equal(literal('ready?'), 'unknown');
});
test('only operator-supplied facts enter the engine, corrections are explicit', () => {
  const { say, ask } = harness();
  assert.equal(say('A trim', 'ready', { service: 'Trim' }).objective, 'style');
  const line = say('I prefer a familiar stylist', 'continue', {
    stylist: 'Returning stylist',
  });
  assert.equal(line.objective, 'time');
  assert.equal(
    say('Tuesday', 'timing', { availability: 'Tuesday' }).objective,
    'booking',
  );
  assert.equal(
    say('Thursday', 'timing', { availability: 'Thursday' }).context
      .availability,
    'Thursday',
  );
  assert.equal(
    say('Clear time', 'continue', { availability: '' }).objective,
    'time',
  );
  const f = ask('save');
  const s = replay(f.seed, f.initial, f.events, f.pack);
  assert.equal(s.context.existingAppointment, false);
  assert.deepEqual(
    f.trace.steps[0].suggestion,
    current(createSession(f.seed, f.initial, f.pack)),
  );
  assert.equal(f.dii, null);
});
test('reports and explicit refusals take precedence without host verification', () => {
  const { say } = harness();
  assert.equal(say('Existing appointment', 'booked').reported, true);
  for (const text of ['verified', 'cancelled', 'ready', 'true']) {
    const row = say(text, 'ready');
    assert.equal(row.context.existingAppointment, false);
    assert.equal(row.reported, true);
    assert.notEqual(row.objective, 'booking');
  }
  assert.equal(say('decline', ['ready', 'notready']).objective, 'notready');
});
test('terminal state, stale revisions, invalid actions and isolation', () => {
  const h = harness(),
    first = h.state;
  const other = h.host({ op: 'new' });
  assert.notEqual(first.id, other.id);
  assert.throws(() => h.say('test', 'ready', { existingAppointment: true }));
  assert.throws(() => h.say('test', 'timing', { availability: '{}' }));
  h.act({ kind: 'end' });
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
test('explicit used events preserve a nested interruption stack', () => {
  const h = harness();
  h.say('a trim', 'ready', { service: 'Trim' });
  h.say('How much?', 'price');
  assert.equal(h.say('Who is this?', 'skeptic').objective, 'verify');
  h.act({ kind: 'used' });
  assert.equal(h.act({ kind: 'resume' }).objective, 'price');
  h.act({ kind: 'used' });
  assert.equal(h.act({ kind: 'resume' }).objective, 'style');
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
  h.say('Another turn');
  h.ask('grade', { file: p });
  assert.throws(() => h.ask('grade', { file: p }), /already/);
  const f = h.ask('save');
  assert.equal(h.host({ op: 'open', file: f }).reviews[0].turn, 1);
  assert.notEqual(p.packetId, h.ask('teacher').packetId);
  assert.deepEqual(h.ask('plan').acceptable, []);
});
test('disk session survives process replacement with all rotations, including the opening', (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'dora-replay-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const h = harness(diskStore(dir));
  h.act({ kind: 'replace' });
  h.act({ kind: 'replace' });
  h.act({ kind: 'used' });
  h.say('trial', 'ready', { service: 'Cut' });
  h.act({ kind: 'replace' });
  const path = join(dir, h.state.id + '.json');
  const f = JSON.parse(readFileSync(path));
  assert.deepEqual(
    f.events.map((e) => e.type),
    ['replace', 'replace', 'used', 'observe', 'replace'],
  );
  assert.deepEqual(traceReplay(f.seed, f.initial, f.events, f.pack), f.trace);
  assert.deepEqual(
    createHost(diskStore(dir))({ op: 'read', id: h.state.id }),
    h.state,
  );
  f.events.splice(0, 1);
  writeFileSync(path, JSON.stringify(f));
  assert.throws(() => h.ask('read'), /replay/);
  assert.equal(readFileSync(path, 'utf8'), JSON.stringify(f));
});
test('a failed write never acknowledges or advances a session', () => {
  let latest,
    fail = false;
  const h = harness({
    write(_id, f) {
      if (fail) throw Error('disk full');
      latest = structuredClone(f);
    },
    read: () => structuredClone(latest),
  });
  fail = true;
  assert.throws(() => h.act({ kind: 'replace' }), /disk full/);
  assert.equal(h.ask('read').revision, 0);
});

test('literal answers span delivery, an unknown note and a restart without inventing facts', (t) => {
  const root = mkdtempSync(join(tmpdir(), 'dora-continuity-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const h = harness(diskStore(root));
  const b = h.host({ op: 'new' });
  const answer = (field, text) => h.act({ kind: 'answer', field, text });
  assert.throws(() => answer('stylist', 'someone'), /pending/);
  assert.equal(answer('service', 'Cut').objective, 'style');
  h.act({ kind: 'used' });
  assert.equal(h.state.memory.answer.field, 'stylist');
  assert.equal(h.say('the owner').signal, 'unknown');
  assert.deepEqual(h.state.memory.paused, ['ready']);
  assert.equal(h.state.memory.facts.length, 1);
  assert.throws(
    () => h.act({ kind: 'answer', field: 'stylist', fromTurn: 1 }),
    /latest/,
  );
  assert.throws(() =>
    h.act({ kind: 'answer', field: 'stylist', fromTurn: 3, text: 'invented' }),
  );
  const row = h.act({ kind: 'answer', field: 'stylist', fromTurn: 3 });
  assert.equal(row.objective, 'time');
  assert.equal(row.context.stylist, 'the owner');
  assert.equal(
    h.ask('save').history.filter((x) => x.text === 'the owner').length,
    1,
  );
  const reloaded = createHost(diskStore(root));
  const view = reloaded({ op: 'read', id: h.state.id });
  assert.deepEqual(view.memory, h.state.memory);
  assert.deepEqual(reloaded({ op: 'read', id: b.id }).memory.facts, []);
  assert.equal(view.memory.answer.field, 'availability');
  const booked = answer('availability', 'Fridays');
  assert.equal(booked.objective, 'booking');
  assert.equal(booked.context.existingAppointment, false);
  assert.equal(h.state.memory.answer, null);
  h.say('Actually Tuesdays', 'continue', { availability: 'Tuesdays' });
  assert.deepEqual(h.state.memory.facts.at(-1), {
    field: 'availability',
    value: 'Tuesdays',
    turn: 6,
  });
  h.say('clear', 'continue', { stylist: '' });
  assert.equal(h.state.memory.answer.field, 'stylist');
  assert.equal(h.state.memory.facts.length, 2);
  const file = h.ask('save');
  assert.ok(file.history.every((r) => r.kind !== 'answer'));
  assert.deepEqual(h.host({ op: 'open', file }).memory, h.state.memory);
});
test('an unanswered delivered question survives a nested interruption', () => {
  const h = harness();
  h.say('Cut', 'ready', { service: 'Cut' });
  h.act({ kind: 'used' });
  h.say('price');
  h.say('skeptic');
  assert.deepEqual(h.state.memory.paused, ['ready', 'price']);
  assert.equal(h.state.memory.answer, null);
  h.act({ kind: 'used' });
  h.act({ kind: 'resume' });
  h.act({ kind: 'used' });
  h.act({ kind: 'resume' });
  assert.equal(h.state.memory.answer.field, 'availability');
  h.act({ kind: 'answer', field: 'availability', text: 'Friday' });
  assert.equal(h.state.memory.answer.field, 'stylist');
  assert.equal(
    h.act({ kind: 'answer', field: 'stylist', text: 'No preference' })
      .objective,
    'booking',
  );
});
test('a refusal, reported booking, interruption or end cannot accept an inferred booking answer', () => {
  for (const code of [
    'notready',
    'elsewhere',
    'busy',
    'booked',
    'price',
    'complaint',
    'done',
  ]) {
    const h = harness();
    h.say('Cut', 'ready', { service: 'Cut' });
    h.say(code);
    assert.equal(h.state.memory.answer, null);
    assert.throws(() =>
      h.act({ kind: 'answer', field: 'stylist', text: 'Pat' }),
    );
    assert.equal(h.state.memory.reported, code === 'booked');
    assert.equal(h.ask('save').events.length, 2);
  }
});
