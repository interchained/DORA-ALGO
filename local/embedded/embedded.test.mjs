import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { createHost } from '../session.mjs';
import { diskStore, rootFor } from '../storage.mjs';
import { fileURLToPath } from 'node:url';

const dir = mkdtempSync(join(tmpdir(), 'dora-nedb-'));
process.env.DORA_HOME = dir;
process.env.DORA_STORAGE = 'nedb';
const port = 43121;
// Test restart in separate processes. No simultaneous access to the same database.
function run(code) {
  const output = execFileSync(
    process.execPath,
    ['--input-type=module', '-e', code],
    {
      cwd: fileURLToPath(new URL('.', import.meta.url)),
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
    },
  );
  return JSON.parse(output.trim().split('\n').at(-1));
}
test('pre-existing JSON histories remain readable after selecting NEDB', (t) => {
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const old = createHost(diskStore(rootFor(port)));
  const a = old({ op: 'new' });
  const b = old({ op: 'new' });
  const setup =
    "import {selectStore} from './store.mjs'; import {createHost} from '../session.mjs';const h=createHost(selectStore(43121));";
  const rows = run(
    setup +
      "const one=h({op:'read',id:'" +
      a.id +
      "'});const two=h({op:'read',id:'" +
      b.id +
      "'});" +
      "const act=(s,input)=>h({op:'act',id:s.id,revision:s.revision,input});" +
      "const v=act(one,{kind:'replace'});act(two,{kind:'text',signal:'ready',text:'Color',patch:{service:'Color'}});" +
      "act(v,{kind:'text',signal:'ready',text:'Trim',patch:{service:'Trim'}});" +
      "console.log(JSON.stringify(h({op:'list'})))",
  );
  assert.equal(rows.length, 2);
  assert.equal(old({ op: 'read', id: a.id }).revision, 0);
  const result = run(
    setup +
      "const id='" +
      a.id +
      "';const cp=h({op:'checkpoints',id});" +
      "const old=h({op:'asOf',id,sequence:cp.at(-1).sequence});const fork=h({op:'open',file:old});" +
      "let blocked=false;try{h({op:'asOf',id,sequence:h({op:'checkpoints',id:'" +
      b.id +
      "'})[0].sequence})}catch{blocked=true}" +
      "console.log(JSON.stringify({cp,fork,blocked,latest:h({op:'read',id})}))",
  );
  assert.deepEqual(
    result.cp.map((x) => x.revision),
    [2, 1],
  );
  assert.equal(result.fork.revision, 1);
  assert.notEqual(result.fork.id, a.id);
  assert.equal(result.fork.rows.at(-1).context.service, '');
  assert.equal(result.latest.rows.at(-1).context.service, 'Trim');
  assert.equal(result.blocked, true);
  assert.equal(result.latest.storage, 'nedb');
});

test('native time travel across restart, non-destructive rollback, undo and stale-tab protection', (t) => {
  const root = mkdtempSync(join(tmpdir(), 'dora-asof-'));
  process.env.DORA_HOME = root;
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const setup =
    "import {selectStore} from './store.mjs'; import {createHost} from '../session.mjs';const h=createHost(selectStore(43122));";
  const fixture = run(
    setup +
      `
    const a=h({op:'new'})
    const change=(s,value)=>h({op:'act',id:s.id,revision:s.revision,input:{kind:'text',signal:'ready',text:value,patch:{service:value}}})
    const s1=change(a,'Color')
    await new Promise(r=>setTimeout(r,40))
    const when=new Date().toISOString()
    await new Promise(r=>setTimeout(r,40))
    const s2=change(s1,'Cut')
    const cold=h({op:'atTime',id:a.id,when})
    if(cold.clock!=='nedb-write'||cold.sequence!==s1.head)throw Error('Cold transaction clock mismatch.')
    console.log(JSON.stringify({id:a.id,when,seq1:s1.head,seq2:s2.head}))
  `,
  );
  const result = run(
    setup +
      `
    const {id,when,seq1,seq2}=${JSON.stringify(fixture)}
    const read=()=>h({op:'read',id})
    const before=read()
    const rollback=(s,sequence)=>h({op:'rollback',id,sequence,revision:s.revision,head:s.head})
    const past=h({op:'atTime',id,when})
    const untouched=read().head===seq2
    const after=rollback(before,seq1)
    let stale=false
    try{h({op:'act',id,revision:before.revision,input:{kind:'replace'}})}catch{stale=true}
    const undo=rollback(after,seq2)
    const fork=h({op:'fork',id,head:undo.head,revision:undo.revision,sequence:seq1})
    const services=[before,after,undo,fork].map(s=>s.rows.at(-1).context.service)
    const earlier=h({op:'atTime',id,when:'2000-01-01T00:00:00.000Z'})
    const count=h({op:'checkpoints',id}).length
    console.log(JSON.stringify({seq:past.sequence,clock:past.clock,untouched,stale,services,count,earlier,isolated:fork.id!==id&&read().head===undo.head}))
  `,
  );
  assert.equal(result.seq, fixture.seq1);
  assert.ok(['nedb-write', 'session-save'].includes(result.clock));
  assert.deepEqual(result.services, ['Cut', 'Color', 'Cut', 'Color']);
  assert.ok(result.stale && result.untouched && result.isolated);
  assert.equal(result.count, 5);
  assert.equal(result.earlier, null);
  const again = run(
    setup +
      `
    const id='${fixture.id}'
    const all=h({op:'checkpoints',id})
    const seen=all.map(({sequence})=>h({op:'asOf',id,sequence}).history.at(-1)?.text||'')
    console.log(JSON.stringify(seen))
  `,
  );
  assert.deepEqual(again, ['Cut', 'Color', 'Cut', 'Color', '']);
});

test('configured native startup and a legacy checkpoint preserve the original and isolate teacher packets', (t) => {
  const root = mkdtempSync(join(tmpdir(), 'dora-snapshot-'));
  process.env.DORA_HOME = root;
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const old = createHost(diskStore(rootFor(43126)));
  const a = old({ op: 'new' });
  const original = old({
    op: 'act',
    id: a.id,
    revision: 0,
    input: { kind: 'answer', field: 'service', text: 'Trim' },
  });
  const result = run(`
    import {selectStore} from './store.mjs'
    import {createHost} from '../session.mjs'
    import assert from 'node:assert/strict'
    for(const name of ['NEDB_PORTAL_READS','NITRO_NEDB_HYDRATION','NEDB_FAST_FSYNC'])delete process.env[name]
    const store=selectStore(43126)
    const h=createHost(store)
    const id='${original.id}'
    const act=(op,v={})=>h({op,id,revision:1,...v})
    assert.equal(act('read').head,null)
    const first=act('checkpoint')
    assert.throws(()=>act('checkpoint'))
    assert.throws(()=>act('atTime',{when:'2026-13-01T02:03:04.001Z'}))
    assert.throws(()=>act('atTime',{when:'yesterday'}))
    assert.throws(()=>act('asOf',{sequence:'0'}))
    const teacher=act('teacher')
    assert.throws(()=>act('rollback',{sequence:first.head,head:first.head}),/changed/)
    const current=act('read')
    assert.notEqual(first.head,current.head)
    const fork=act('fork',{sequence:current.head,head:current.head})
    assert.equal(fork.packet,null)
    assert.equal(act('read').packet,teacher.packetId)
    assert.deepEqual(fork.memory,first.memory)
    assert.deepEqual(act('save').trace,h({op:'save',id:fork.id,revision:1}).trace)
    const reverted=act('rollback',{sequence:first.head,head:current.head})
    assert.equal(reverted.packet,null)
    assert.equal(act('asOf',{sequence:current.head}).packets[0].packetId,teacher.packetId)
    console.log(JSON.stringify(store.settings))
  `);
  assert.deepEqual(result, {
    NEDB_PORTAL_READS: '1',
    NITRO_NEDB_HYDRATION: 'true',
    NEDB_FAST_FSYNC: '1',
  });
  assert.deepEqual(old({ op: 'read', id: original.id }), original);
});

test('a simulated reply makes one checkpoint and both engine events survive restart and branching', (t) => {
  const root = mkdtempSync(join(tmpdir(), 'dora-auto-'));
  process.env.DORA_HOME = root;
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const setup =
    "import {selectStore} from './store.mjs'; import {createHost} from '../session.mjs';const h=createHost(selectStore(43128));";
  const fixture = run(
    setup +
      `
    const a=h({op:'new'})
    const id=a.id
    const next=h({op:'reply',id,revision:0,input:{kind:'text',text:'Hello',signal:'warm'}})
    console.log(JSON.stringify({id,original:a.head,head:next.head,revision:next.revision}))
  `,
  );
  const after = run(
    setup +
      `
    const {id,original,head,revision}=${JSON.stringify(fixture)}
    const cp=h({op:'checkpoints',id})
    const historical=h({op:'asOf',id,sequence:head})
    const rollback=h({op:'rollback',id,head,revision,sequence:original})
    const b=h({op:'fork',id,head:rollback.head,revision:rollback.revision,sequence:head})
    const next=h({op:'reply',id:b.id,revision:b.revision,input:{kind:'text',text:'How are you?',signal:'warm'}})
    console.log(JSON.stringify({counts:cp.map(c=>c.revision),actions:historical.events.map(e=>e.type),original:h({op:'read',id}).engineRevision,next:next.rows.at(-1).objective}))
  `,
  );
  assert.deepEqual(after, {
    counts: [2, 0],
    actions: ['used', 'observe'],
    original: 0,
    next: 'concierge',
  });
});
