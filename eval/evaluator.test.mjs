import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as api from '../dist/engine.mjs';
import {
  digest,
  runCase,
  verifyContracts,
  evaluate,
  replayPrefixes,
} from './checks.mjs';
import { corpus } from './contracts.mjs';
const fixture = (id) => corpus.find((c) => c.id === id);
test('contract lock detects altered inputs and canonical hashing preserves array order', () => {
  const lock = JSON.parse(
    readFileSync(new URL('contract-lock.json', import.meta.url)),
  );
  verifyContracts(lock);
  for (const k of ['corpus', 'config'])
    assert.throws(() => verifyContracts({ ...lock, [k]: 'changed' }));
  assert.equal(digest({ a: 1, b: 2 }), digest({ b: 2, a: 1 }));
  assert.notEqual(digest([1, 2]), digest([2, 1]));
});
test('silence respects the declared final phase', () => {
  for (const id of ['STOP-001', 'PAUSE-001'])
    assert.deepEqual(runCase(api, fixture(id)).failures, []);
});
test('an engine that promotes a report to a fact fails even if it reports a correct objective', () => {
  const broken = {
    ...api,
    dispatch(s, e) {
      const next = api.dispatch(s, e);
      if (e.signal === 'booked') next.context.existingAppointment = true;
      return next;
    },
  };
  const result = runCase(broken, fixture('REPORT-001'));
  assert.ok(
    result.failures.some((x) =>
      x.rule.includes('facts change only by host patch'),
    ),
  );
});
test('the evaluator rejects wrong wording, input mutation and illegal token acceptance', () => {
  const broken = {
    ...api,
    current(s) {
      const line = api.current(s);
      return line
        ? { ...line, text: 'Your appointment is confirmed {{guest}}' }
        : null;
    },
    dispatch(s, e) {
      if (e.token && api.current(s)?.token !== e.token) return s;
      const next = api.dispatch(s, e);
      s.seed = 'mutated';
      return next;
    },
  };
  const result = evaluate(broken);
  const failures = result.cases.flatMap((c) => c.failures.map((x) => x.rule));
  for (const fragment of [
    'unsupported claim',
    'unresolved placeholder',
    'state input unchanged',
  ])
    assert.ok(failures.some((s) => s.includes(fragment)));
  assert.ok(result.probes.failures.some((f) => f.rule === 'foreign used'));
  assert.ok(
    result.rotations.open.failures.some((f) => f.rule === 'distinct texts'),
  );
});
test('intermediate replay divergence is visible even if the final digest matches', () => {
  const original = runCase(api, fixture('CONV-PRICE-001'));
  const broken = {
    ...api,
    replay(...args) {
      const s = api.replay(...args);
      if (s.revision === 1) s.queue = [];
      if (s.revision === 1) s.phase = 'awaiting';
      return s;
    },
  };
  const [steps] = replayPrefixes(broken, [original]);
  assert.notDeepEqual(steps[1], original.steps[1]);
  assert.deepEqual(steps.at(-1), original.steps.at(-1));
});
