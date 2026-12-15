import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as esm from '../../dist/engine.mjs';
import cjs from '../../dist/engine.cjs';
import { cases } from './cases.mjs';
import { dora } from './policies.mjs';
import { assess } from './measure.mjs';
for (const scenario of cases) {
  test('public challenge ' + scenario.id, () => {
    const traces = [esm, cjs].map((api) => {
      const next = dora(api);
      return structuredClone(scenario.events).map((event) => next(event));
    });
    assert.deepEqual(traces[0], traces[1]);
    const row = assess(scenario, traces[0]);
    assert.deepEqual(row.integrity, []);
    assert.equal(row.hit, true, JSON.stringify(row));
  });
}
