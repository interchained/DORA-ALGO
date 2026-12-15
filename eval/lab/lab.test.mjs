import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as api from '../../dist/engine.mjs';
import {
  start,
  advance,
  finish,
  teacherPacket,
  readGrades,
  rubrics,
} from './core.mjs';
import { cases } from '../phase2/cases.mjs';
import { assess } from '../phase2/measure.mjs';
const rows = cases.map((plan, index) => {
  const run = start(api, plan, 'run-' + index);
  for (const step of plan.events) advance(api, run, step);
  return finish(api, assess, run);
});
test('lab reproduces both suites and keeps ungraded practice separate', () => {
  assert.equal(rows.length, 24);
  for (const row of rows) {
    assert.equal(row.result.hit, true);
    assert.equal(row.replayMatches, true);
    assert.deepEqual(row.result.integrity, []);
  }
  const run = start(api, null, 'manual');
  advance(api, run, {
    signal: 'ready',
    note: 'A haircut',
    patch: { service: 'Cut' },
  });
  assert.equal(finish(api, assess, run).result.hit, null);
});
test('teacher packets contain no decision labels from the answer key or engine secrets', () => {
  const p = teacherPacket(rows, 'example');
  assert.equal(p.items.length, 24);
  assert.equal(p.items[1].transcript.at(-1).recommendation.objective, 'style');
  assert.doesNotMatch(
    JSON.stringify(p),
    /"(token|expected|acceptable|result|reasons|manifest|seed|audit|engineVersion|elapsedMs|replayMatches)":/,
  );
});
test('validate independent grades and reject mismatched or incomplete packets', () => {
  const p = teacherPacket(rows.slice(0, 2), 'example');
  const g = structuredClone(p);
  g.reviewerCode = 'simulation';
  for (const item of g.items) {
    item.feedback = 'Test only';
    item.critical = false;
    for (const k in rubrics) item.ratings[k] = 4;
  }
  assert.equal(readGrades(g, p).items.length, 2);
  for (const change of [
    (x) => (x.packetId = 'wrong'),
    (x) => x.items.pop(),
    (x) => (x.items[1].id = x.items[0].id),
    (x) => (x.items[0].ratings.autonomy = 6),
    (x) => (x.items[0].critical = null),
  ]) {
    const invalid = structuredClone(g);
    change(invalid);
    assert.throws(() => readGrades(invalid, p));
  }
});
