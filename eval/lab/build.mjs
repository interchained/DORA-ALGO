import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
const read = (file) => readFileSync(new URL(file, import.meta.url), 'utf8');
const hash = (data) => createHash('sha512-256').update(data).digest('hex');
const lock = JSON.parse(read('../phase2/pilot-lock.json'));
for (const [file, value] of Object.entries(lock.files))
  if (hash(read('../phase2/' + file)) !== value)
    throw Error('Phase II input changed: ' + file);
const bundle = (name, path, names) =>
  'const ' +
  name +
  '=(()=>{\n' +
  read(path).replace(/^export /gm, '') +
  '\nreturn {' +
  names +
  '};})();';
const metadata = {
  engine: hash(read('../../dist/engine.mjs')),
  lab: hash(
    ['core.mjs', 'ui.js', 'layout.html', 'build.mjs'].map(read).join('\n'),
  ),
  corpus: hash(read('../phase2/cases.mjs')),
  grader: hash(read('../phase2/measure.mjs')),
  algorithm: 'SHA-512/256',
};
const js = [
  bundle(
    'api',
    '../../dist/engine.mjs',
    'VERSION,createSession,dispatch,current,exportRecord,traceReplay,replay,catalog',
  ),
  bundle(
    'lab',
    'core.mjs',
    'start,advance,finish,teacherPacket,readGrades,gradesVersion,compatibleManifest,seed,rubrics',
  ),
  bundle('pilot', '../phase2/cases.mjs', 'cases'),
  bundle('judge', '../phase2/measure.mjs', 'assess'),
  'const manifest=' + JSON.stringify(metadata) + ';',
  read('ui.js'),
].join('\n');
const path = resolve(process.argv[2] ?? 'DORA-Eval-Lab.html');
writeFileSync(
  path,
  read('layout.html').replace('/*BUNDLE*/', () =>
    js.replace(/<\/script/gi, '<\\/script'),
  ),
);
console.log(path);
