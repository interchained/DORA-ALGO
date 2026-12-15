import { cpus } from 'node:os';
import * as api from '../dist/engine.mjs';
import { benchmark } from './workload.mjs';
console.log(process.version, process.platform, process.arch, cpus()[0].model);
console.table(
  benchmark(api, { histories: [0, 10, 50], warmup: 1000, samples: 5000 }),
);
