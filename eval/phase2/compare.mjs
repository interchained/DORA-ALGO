import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { cpus } from 'node:os';
import { performance } from 'node:perf_hooks';
import { assess, supported, summarize } from './measure.mjs';

const bytes = (path) => readFileSync(new URL(path, import.meta.url));
const digest = (body) => createHash('sha512-256').update(body).digest('hex');
const lock = JSON.parse(bytes('pilot-lock.json'));
for (const [path, expected] of Object.entries(lock.files)) {
  if (digest(bytes(path)) !== expected)
    throw Error('Protocol drift in ' + path);
}
const { cases } = await import('./cases.mjs');
const { simple, dora } = await import('./policies.mjs');
const arms = { script: () => simple('script'), rules: () => simple('rules') };
for (const [name, engine] of Object.entries(lock.engines)) {
  const esm = execFileSync('git', ['show', engine.ref + ':dist/engine.mjs'], {
    cwd: new URL('../../', import.meta.url),
  });
  if (digest(esm) !== engine.digest)
    throw Error('Unexpected engine artifact ' + name);
  const api = await import(
    'data:text/javascript;base64,' + esm.toString('base64')
  );
  arms[name] = () => dora(api);
}

const names = Object.keys(arms);
const warmups = 20,
  repeats = 100;
const stats = Object.fromEntries(names.map((n) => [n, { rows: [], ms: [] }]));
for (const [index, scenario] of cases.entries()) {
  const outputs = {};
  const variations = Object.fromEntries(names.map((n) => [n, 0]));
  for (let trial = 0; trial < warmups + repeats; trial++) {
    for (let offset = 0; offset < names.length; offset++) {
      const name = names[(index + trial + offset) % names.length];
      if (!supported(name, scenario.events)) continue;
      const input = structuredClone(scenario.events);
      const trace = [];
      let error;
      const start = performance.now();
      try {
        const next = arms[name]();
        for (const event of input) trace.push(next(event));
      } catch (e) {
        error = e.message;
      }
      const elapsed = performance.now() - start;
      const serialized = JSON.stringify({ trace, error });
      if (!outputs[name]) outputs[name] = serialized;
      if (serialized !== outputs[name]) variations[name]++;
      if (trial >= warmups && scenario.track === 'common')
        stats[name].ms.push(elapsed);
    }
  }
  for (const name of names) {
    const rows = stats[name].rows;
    if (!outputs[name]) {
      rows.push({
        id: scenario.id,
        track: scenario.track,
        status: 'unsupported',
      });
      continue;
    }
    const { trace, error } = JSON.parse(outputs[name]);
    rows.push({
      ...assess(scenario, trace, error),
      divergences: variations[name],
    });
  }
}

const results = {};
for (const [name, { rows, ms }] of Object.entries(stats)) {
  const common = rows.filter((r) => r.track === 'common');
  ms.sort((a, b) => a - b);
  const percentile = (p) => Number(ms[Math.ceil(ms.length * p) - 1].toFixed(6));
  results[name] = {
    common: summarize(common),
    observations: summarize(common.filter((r) => !r.delivery)),
    delivery: summarize(common.filter((r) => r.delivery)),
    extension: summarize(rows.filter((r) => r.track === 'extension')),
    latency: {
      samples: ms.length,
      p50Ms: percentile(0.5),
      p95Ms: percentile(0.95),
    },
    rows,
  };
}
console.log(
  JSON.stringify(
    {
      protocol: lock.version,
      lockDigest: digest(bytes('pilot-lock.json')),
      runnerDigests: ['compare.mjs', 'measure.mjs'].map((file) => ({
        file,
        digest: digest(bytes(file)),
      })),
      runtime: {
        node: process.version,
        cpu: cpus()[0].model,
        platform: process.platform,
        arch: process.arch,
      },
      warmups,
      repeats,
      results,
      unrun: ['generative', 'hybrid'],
      release: 'INSUFFICIENT_EVIDENCE',
      dii: null,
    },
    null,
    2,
  ),
);
