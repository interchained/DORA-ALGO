import { cpus } from 'node:os';
import { performance } from 'node:perf_hooks';
import { createSession, dispatch, current } from '../dist/engine.mjs';
console.log(process.version, process.platform, process.arch, cpus()[0].model);
function p95(fn) {
  for (let i = 0; i < 1000; i++) fn();
  const samples = [];
  for (let i = 0; i < 5000; i++) {
    const t = performance.now();
    fn();
    samples.push(performance.now() - t);
  }
  return samples.sort((a, b) => a - b)[4749].toFixed(4);
}
for (const size of [0, 10, 50]) {
  let s = createSession('benchmark', { guest: 'Example' });
  for (let i = 0; i < size; i++) {
    s = dispatch(s, { type: 'observe', signal: i % 2 ? 'price' : 'complaint' });
    s = dispatch(s, { type: 'used', token: current(s).token });
  }
  s = dispatch(s, { type: 'observe', signal: 'ready' });
  console.log({
    history: s.history.length,
    observeMs: p95(() => dispatch(s, { type: 'observe', signal: 'price' })),
    usedMs: p95(() => dispatch(s, { type: 'used', token: current(s).token })),
    currentMs: p95(() => current(s)),
  });
}
