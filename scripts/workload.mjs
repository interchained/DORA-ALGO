import { performance } from 'node:perf_hooks';
export function benchmark(
  { createSession, dispatch, current },
  { histories, warmup, samples: count },
) {
  function p95(fn) {
    for (let i = 0; i < warmup; i++) fn();
    const samples = [];
    for (let i = 0; i < count; i++) {
      const t = performance.now();
      fn();
      samples.push(performance.now() - t);
    }
    return samples.sort((a, b) => a - b)[Math.ceil(count * 0.95) - 1];
  }
  return histories.map((size) => {
    let s = createSession('benchmark', { guest: 'Example' });
    for (let i = 0; i < size; i++) {
      s = dispatch(s, {
        type: 'observe',
        signal: i % 2 ? 'price' : 'complaint',
      });
      s = dispatch(s, { type: 'used', token: current(s).token });
    }
    s = dispatch(s, { type: 'observe', signal: 'ready' });
    return {
      history: s.history.length,
      observeMs: p95(() => dispatch(s, { type: 'observe', signal: 'price' })),
      usedMs: p95(() => dispatch(s, { type: 'used', token: current(s).token })),
      currentMs: p95(() => current(s)),
    };
  });
}
