// Repository-only development harness. Scenario and replay checks run outside the live engine.
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { cpus } from 'node:os';
import { fileURLToPath } from 'node:url';
import { benchmark } from '../scripts/workload.mjs';
import { config } from './contracts.mjs';
import { digest, hashBytes, verifyContracts } from './checks.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const file = (path) => readFileSync(new URL('../' + path, import.meta.url));
const git = (...args) => execFileSync('git', args, { cwd: root });
const lock = JSON.parse(file('eval/contract-lock.json'));
verifyContracts(lock);
const pkg = JSON.parse(file('package.json'));
if (Object.keys(pkg.dependencies ?? {}).length)
  throw Error('Unexpected runtime dependency');
const formats = ['mjs', 'cjs'];
const artifacts = {};
for (const format of formats) {
  const path = 'dist/engine.' + format;
  const bytes = file(path);
  if (!git('show', 'HEAD:' + path).equals(bytes))
    throw Error('Build differs from committed ' + path);
  artifacts[format] = hashBytes(bytes);
}
const evaluatorFiles = [
  'eval/run.mjs',
  'eval/worker.mjs',
  'eval/checks.mjs',
  'eval/contracts.mjs',
  'scripts/workload.mjs',
];
const manifest = {
  schema: 'dora.eval.v1',
  version: pkg.version,
  protocol: config.version,
  algorithm: 'SHA-512/256',
  artifacts,
  ...lock,
  evaluator: digest(
    evaluatorFiles.map((path) => [path, hashBytes(file(path))]),
  ),
  runtime: {
    node: process.version,
    platform: process.platform,
    arch: process.arch,
    cpu: cpus()[0]?.model,
  },
};
const effects = [];
function worker(format, cases) {
  const input = JSON.stringify({
    format,
    expected: artifacts[format],
    version: pkg.version,
    cases,
  });
  const { data, effects: attempts } = JSON.parse(
    execFileSync(process.execPath, ['eval/worker.mjs'], {
      cwd: root,
      input,
      timeout: 30000,
      maxBuffer: 8 * 1024 * 1024,
    }),
  );
  effects.push(...attempts);
  return data;
}

const runs = {};
for (const format of formats) {
  const result = worker(format);
  const expected = result.cases.map((c) => c.steps);
  const replays = [];
  for (let i = 0; i < config.replayRunsPerFormat; i++) {
    const actual = worker(format, result.cases);
    const divergences = [];
    for (const [j, steps] of expected.entries()) {
      for (const [k, step] of steps.entries()) {
        if (!actual[j]?.[k] || digest(actual[j][k]) !== digest(step))
          divergences.push({ scenario: result.cases[j].id, prefix: k });
      }
    }
    replays.push({ digest: digest(actual), divergences });
  }
  const groups = [
    ...result.cases,
    ...Object.values(result.rotations),
    result.probes,
    result.coverage,
  ];
  runs[format] = {
    result,
    replays,
    traceDigest: digest(expected),
    assertions: groups.reduce((n, x) => n + x.assertions, 0),
    failures: groups.reduce((n, x) => n + x.failures.length, 0),
  };
}

const parity = digest(runs.mjs.result) === digest(runs.cjs.result);
const replay = Object.values(runs).every((r) =>
  r.replays.every((t) => t.digest === r.traceDigest),
);
const checksPassed =
  parity &&
  replay &&
  !effects.length &&
  Object.values(runs).every((r) => !r.failures);
const timing = benchmark(await import('../dist/engine.mjs'), config.bench);
const withinBudget = timing.every((row) =>
  [row.observeMs, row.usedMs, row.currentMs].every(
    (t) => t < config.bench.p95BudgetMs,
  ),
);
const primary = runs.mjs.result;
const summary = {
  manifest,
  scenarioCount: primary.cases.length,
  passedScenarios: primary.cases.filter((c) => c.failures.length === 0).length,
  prefixesPerRun: primary.cases.reduce((n, c) => n + c.steps.length, 0),
  formats: formats.length,
  replayRunsPerFormat: config.replayRunsPerFormat,
  replay,
  parity,
  effects,
  objectives: Object.keys(primary.rotations).length,
  variants: Object.values(primary.rotations).reduce(
    (sum, x) => sum + x.total,
    0,
  ),
  modules: Object.fromEntries(
    formats.map((f) => [
      f,
      {
        assertions: runs[f].assertions,
        failures: runs[f].failures,
        traceDigest: runs[f].traceDigest,
        replayDigests: runs[f].replays.map((r) => r.digest),
      },
    ]),
  ),
  benchmark: { ...config.bench, format: 'mjs', timing, withinBudget },
  automatedChecks: checksPassed ? 'PASS' : 'FAIL',
  release:
    checksPassed && withinBudget ? 'INSUFFICIENT_EVIDENCE' : 'RELEASE_BLOCKED',
  missing: config.unmeasured,
  dii: null,
};
const full = process.argv.includes('--json') || !checksPassed;
console.log(JSON.stringify(full ? { summary, runs } : summary, null, 2));
// Keep timing noise out of CI correctness. Report any budget miss as a release blocker.
if (!checksPassed) process.exitCode = 1;
