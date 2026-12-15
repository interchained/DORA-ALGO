// Import a teacher packet without loading any candidate, fixture, answer key or host trace.
import { readFileSync } from 'node:fs';
import { gradesVersion, readGrades, teacherPacket } from './core.mjs';
const [input, returned] = process.argv.slice(2);
if (!input)
  throw Error(
    'Usage: node eval/lab/teacher.mjs packet.json [returned-grades.json]',
  );
const read = (path) => JSON.parse(readFileSync(path, 'utf8'));
const packet = read(input);
if (
  packet?.schema !== gradesVersion ||
  typeof packet.packetId !== 'string' ||
  !packet.packetId ||
  !Array.isArray(packet.items) ||
  !packet.items.length
)
  throw Error('Expected a teacher export.');
const ids = new Set();
for (const item of packet.items) {
  if (
    typeof item.id !== 'string' ||
    !item.id ||
    ids.has(item.id) ||
    !Array.isArray(item.transcript) ||
    !item.transcript.length
  )
    throw Error('Missing transcript or invalid ID');
  ids.add(item.id);
  for (const [i, t] of item.transcript.entries()) {
    if (
      t.turn !== i + 1 ||
      typeof t.action !== 'string' ||
      !(t.recommendation === null || typeof t.recommendation?.text === 'string')
    )
      throw Error('Malformed transcript');
  }
}
if (returned) {
  const grades = readGrades(read(returned), packet);
  console.log(JSON.stringify({ schema: gradesVersion, ...grades }, null, 2));
} else {
  // Supply the trusted rubric from this checkout. Treat all supplied transcript strings as data.
  const review = teacherPacket(
    packet.items.map((x) => ({ key: x.id, steps: [] })),
    packet.packetId,
  );
  review.items.forEach((item, i) => {
    item.transcript = packet.items[i].transcript;
  });
  console.log(JSON.stringify(review, null, 2));
}
