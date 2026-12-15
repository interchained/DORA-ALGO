import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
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
  compatibleManifest,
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

test('the actual browser bundle can reopen its own stored review with a critical flag', () => {
  const html = readFileSync(
    new URL('../../DORA-Eval-Lab.html', import.meta.url),
    'utf8',
  );
  const source = html.match(/const lab=\(\(\)=>\{[\s\S]+?\}\)\(\);/)[0];
  const bundled = runInNewContext(source + '\nlab');
  const packet = teacherPacket(rows.slice(0, 1), 'regression');
  packet.reviewerCode = 'test';
  packet.items[0].critical = true;
  packet.items[0].feedback = 'Synthetic test only';
  for (const key in rubrics) packet.items[0].ratings[key] = 4;
  const saved = JSON.parse(JSON.stringify(bundled.readGrades(packet, packet)));
  const restored = bundled.readGrades(
    { ...saved, schema: bundled.gradesVersion },
    packet,
  );
  assert.equal(restored.items[0].critical, true);
  assert.equal(restored.items[0].feedback, packet.items[0].feedback);
});

test('legacy lab evidence requires matching engine, evaluator and corpus', () => {
  const current = {
    lab: 'new',
    engine: 'engine',
    grader: 'grader',
    corpus: 'corpus',
    algorithm: 'SHA-512/256',
  };
  const saved = {
    ...current,
    lab: '47cf68f4975d38dca94b2e6a2e5b5b650a6e605a4ab7ee803444518cb15fa739',
  };
  assert.ok(compatibleManifest(current, current));
  assert.ok(compatibleManifest(saved, current));
  for (const k of Object.keys(current))
    assert.equal(
      compatibleManifest({ ...saved, [k]: 'other' }, current),
      false,
    );
});
