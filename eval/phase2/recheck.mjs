// Retain the archived comparison verbatim. Substitute only the new candidate in a temporary copy.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import assert from 'node:assert/strict';
const candidate = {
  ref: '88703c99f6cb2250863904c4e2eb4dddccf18965',
  digest: '3e2c3301cb61d6242536495b1c72f62e74c78b64b7d2184d1a8c10994eb39843',
};
const frozen = 'be9d7a396a1e02a4f7b19d54926dab46be2c52f4';
const git = (...args) =>
  execFileSync('git', args, { cwd: new URL('../../', import.meta.url) });
const original = JSON.parse(
  readFileSync(
    new URL('../reports/phase2-before-be9d7a3.json', import.meta.url),
  ),
);
const source = (file) => git('show', frozen + ':eval/phase2/' + file);
const lock = JSON.parse(source('pilot-lock.json'));
const temp = mkdtempSync(join(tmpdir(), 'dora-pilot-'));
try {
  for (const file of [...Object.keys(lock.files), 'measure.mjs', 'compare.mjs'])
    writeFileSync(join(temp, file), source(file));
  lock.engines.current = candidate;
  writeFileSync(
    join(temp, 'pilot-lock.json'),
    JSON.stringify(lock, null, 2) + '\n',
  );
  const run = JSON.parse(
    execFileSync(process.execPath, [join(temp, 'compare.mjs')], {
      env: {
        ...process.env,
        GIT_DIR: git('rev-parse', '--absolute-git-dir').toString().trim(),
      },
    }),
  );
  assert.deepEqual(run.runnerDigests, original.runnerDigests);
  for (const name of ['script', 'rules', 'legacy'])
    assert.deepEqual(run.results[name].rows, original.results[name].rows);
  console.log(JSON.stringify({ frozen, candidate, ...run }, null, 2));
} finally {
  rmSync(temp, { recursive: true, force: true });
}
