import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { createHash } from 'node:crypto';
const file = (name) => readFileSync(new URL(name, import.meta.url), 'utf8');
function bundle(path, keys) {
  const code = file(path)
    .replace(/^import .*$/gm, '')
    .replace(/^export /gm, '');
  return '(()=>{\n' + code + '\nreturn {' + keys + '}\n})()';
}
export function render(offline) {
  const digest = createHash('sha512-256')
    .update(file('../dist/engine.mjs').replace(/\r\n/g, '\n'))
    .digest('hex');
  if (
    digest !==
    '3e2c3301cb61d6242536495b1c72f62e74c78b64b7d2184d1a8c10994eb39843'
  )
    throw Error('This Talk build requires the DORA 1.1 module from 5e8f8f6.');
  const source = [
    "'use strict'",
    'const offline=' + Boolean(offline),
    'const {clean,literal,signals,adapterVersion}=' +
      bundle('observe.mjs', 'clean,literal,signals,adapterVersion'),
    ...(offline
      ? [
          'const engine=' +
            bundle(
              '../dist/engine.mjs',
              'VERSION,createSession,current,dispatch,replay,traceReplay',
            ),
          'const lab=' +
            bundle(
              '../eval/lab/core.mjs',
              'teacherPacket,readGrades,gradesVersion',
            ),

          'const {createHost,summary}=' +
            bundle('session.mjs', 'createHost,summary'),
        ]
      : []),
    file('browser.js'),
  ].join(';\n');
  return file('layout.html')
    .replace('CONNECT', offline ? "'none'" : "'self'")
    .replace('/*APP*/', () => source.replace(/<\/script/gi, '<\\/script'));
}
if (
  process.argv[1] &&
  resolve(process.argv[1]) === fileURLToPath(import.meta.url)
)
  writeFileSync(process.argv[2] || 'DORA-Talk.html', render(true));
