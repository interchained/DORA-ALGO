// A fresh Node process for each format and replay iteration. Load only the locked local distribution.
import fs from 'node:fs';
import net from 'node:net';
import child from 'node:child_process';
import { syncBuiltinESMExports } from 'node:module';
import { evaluate, hashBytes, replayPrefixes } from './checks.mjs';

const { format, expected, version, cases } = JSON.parse(
  fs.readFileSync(0, 'utf8'),
);
if (!['mjs', 'cjs'].includes(format)) throw Error('Invalid module format');
const file = new URL('../dist/engine.' + format, import.meta.url);
const source = fs.readFileSync(file);
if (hashBytes(source) !== expected) throw Error('Artifact digest mismatch');
if (/\b(?:import|require)\b/.test(source.toString()))
  throw Error('Unexpected dependency in standalone engine');
const loaded = await import(file);
const api = format === 'mjs' ? loaded : loaded.default;
if (api.VERSION !== version)
  throw Error('Package and engine versions disagree');

// Tripwires for common runtime I/O paths, scoped to this test process.
const effects = [];
const restore = [];
function guard(target, name) {
  const original = target[name];
  target[name] = () => {
    effects.push(name);
    throw Error('Unexpected engine I/O: ' + name);
  };
  restore.push(() => {
    target[name] = original;
  });
}
for (const key of [
  'readFile',
  'writeFile',
  'appendFile',
  'open',
  'unlink',
  'rename',
  'mkdir',
  'rm',
]) {
  for (const name of [key, key + 'Sync']) guard(fs, name);
  guard(fs.promises, key);
}
for (const key of [
  'spawn',
  'spawnSync',
  'exec',
  'execSync',
  'execFile',
  'execFileSync',
  'fork',
])
  guard(child, key);
guard(net.Socket.prototype, 'connect');
guard(globalThis, 'fetch');
syncBuiltinESMExports();
let data;
try {
  data = cases ? replayPrefixes(api, cases) : evaluate(api);
} finally {
  for (const undo of restore) undo();
  syncBuiltinESMExports();
}
process.stdout.write(JSON.stringify({ data, effects }));
