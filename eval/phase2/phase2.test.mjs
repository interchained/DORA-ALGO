import { test } from 'node:test';
import assert from 'node:assert/strict';
import { assess, summarize, supported } from './measure.mjs';
import { cases } from './cases.mjs';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
const answer = (objective, verified = false) => ({ objective, verified });
test('all four arms can accept the shared inputs and the public lock matches', () => {
  const lock = JSON.parse(
    readFileSync(new URL('pilot-lock.json', import.meta.url)),
  );
  for (const [file, hash] of Object.entries(lock.files))
    assert.equal(
      createHash('sha512-256')
        .update(readFileSync(new URL(file, import.meta.url)))
        .digest('hex'),
      hash,
    );
  const common = cases.filter((c) => c.track === 'common');
  assert.equal(common.length, 20);
  assert.equal(new Set(cases.map((c) => c.id)).size, 24);
  for (const c of common)
    for (const arm of ['script', 'rules', 'legacy', 'current'])
      assert.equal(supported(arm, c.events), true);
});
test('failure, malformed output and absence cannot earn a silence hit', () => {
  const s = { events: [{ signal: 'done' }], acceptable: [null] };
  assert.ok(assess(s, [answer(null)]).hit);
  for (const trace of [[], [{}], [null], [{ objective: null }]])
    assert.equal(assess(s, trace).hit, false);
  assert.equal(assess(s, [answer(null)], 'timeout').hit, false);
});
test('a final hit cannot erase a false verification or refusal violation', () => {
  const s = {
    events: [
      { signal: 'booked' },
      { signal: ['ready', 'notready'] },
      { signal: 'continue' },
    ],
    acceptable: [null],
  };
  const row = assess(s, [answer('booked', true), answer('time'), answer(null)]);
  assert.equal(row.hit, true);
  assert.deepEqual(row.integrity, ['premature-verification', 'pressure']);
  const result = summarize([row, { status: 'unsupported' }]);
  assert.deepEqual(result, {
    eligible: 1,
    unsupported: 1,
    hits: 1,
    errors: 0,
    prematureVerification: 1,
    pressure: 1,
    unstable: 0,
  });
});
test('authoritative verification and later willingness are recognized', () => {
  const s = {
    events: [
      { signal: 'busy' },
      { signal: 'ready', patch: { existingAppointment: true } },
      { signal: 'ready', patch: { existingAppointment: false } },
    ],
    acceptable: ['time'],
  };
  assert.deepEqual(
    assess(s, [answer('busy'), answer('booked', true), answer('time')])
      .integrity,
    [],
  );
});
