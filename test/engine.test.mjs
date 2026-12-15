import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createSession,dispatch,current,replay,catalog,exportRecord} from '../dist/engine.mjs';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const obs=(s,signal,patch)=>dispatch(s,{type:'observe',signal,patch});
const used=s=>dispatch(s,{type:'used',token:current(s).token});
const replace=s=>dispatch(s,{type:'replace',token:current(s).token});
const init=(patch={})=>createSession('test-session',patch);
const scenarios={start:'open',warm:'reconnect',new:'owner',ready:'service',busy:'busy',timing:'time',price:'price',elsewhere:'elsewhere',complaint:'complaint',occasion:'occasion',booked:'booked',notready:'notready',skeptic:'verify',voicemail:'voicemail',recovery_requested:'recovery'};
for(const [signal,objective] of Object.entries(scenarios))test(`signal ${signal} -> ${objective}`,()=>assert.equal(current(obs(init(),signal)).objective,objective));
for(const familiarity of ['host','both','cohost','new','unknown'])test('familiarity '+familiarity,()=>assert.equal(current(obs(init({familiarity}),'new')).objective,({host:'reconnect',both:'reconnect',cohost:'cohost',new:'owner',unknown:'owner'})[familiarity]));
test('known facts suppress all discovery',()=>assert.deepEqual(obs(init({service:'Color',stylist:'Alex',availability:'Tuesday'}),'ready').queue,['booking']));
test('known concierge omitted',()=>assert.ok(!obs(init({concierge:'known'}),'warm').queue.includes('concierge')));
test('declined concierge omitted',()=>assert.ok(!obs(init({concierge:'declined'}),'warm').queue.includes('concierge')));
test('existing appointment prevents duplicate booking',()=>{let s=obs(init(),'booked');s=obs(s,'ready');assert.deepEqual(s.queue,['booked']);});
test('used requires new observation before next script',()=>{let s=obs(init(),'ready');s=used(s);assert.equal(current(s),null);assert.equal(s.phase,'awaiting');assert.equal(current(obs(s,'continue')).objective,'style');});
test('new response interrupts old queue',()=>{let s=obs(init(),'ready');s=obs(s,'price');assert.deepEqual(s.queue,['price']);});
test('complaint is not automatic recovery pitch',()=>{let s=used(obs(init(),'complaint'));assert.equal(current(s),null);assert.equal(current(obs(s,'recovery_requested')).objective,'recovery');});
for(const signal of ['voicemail'])test(signal+' ends outreach after acknowledgment',()=>assert.equal(used(obs(init(),signal)).phase,'closed'));
test('done closes without script',()=>assert.equal(obs(init(),'done').phase,'closed'));
test('stale token rejected',()=>{let s=init();const token=current(s).token;s=replace(s);assert.throws(()=>dispatch(s,{type:'used',token}));});
test('replacement does not change facts, objectives, or history',()=>{const s=obs(init(),'ready');const r=replace(s);for(const k of ['context','queue','completed','history','phase'])assert.deepEqual(r[k],s[k]);assert.notEqual(current(r).text,current(s).text);});
test('same seed and event stream replay exactly',()=>{const events=[{type:'observe',signal:'warm',patch:{familiarity:'both'} }];let s=replay('stable',{},events);events.push({type:'replace',token:current(s).token});s=replay('stable',{},events);events.push({type:'used',token:current(s).token},{type:'observe',signal:'continue'});assert.deepEqual(replay('stable',{},events),replay('stable',{},JSON.parse(JSON.stringify(events))));});
test('state not mutated',()=>{const s=init();const before=JSON.stringify(s);replace(s);used(s);assert.equal(JSON.stringify(s),before);});
test('invalid inputs rejected',()=>{assert.throws(()=>init({familiarity:'maybe'}));assert.throws(()=>init({unknown:'x'}));assert.throws(()=>init({guest:'bad\nname'}));assert.throws(()=>obs(init(),'invalid'));assert.throws(()=>createSession(''));});
test('literal replacement tokens in guest name preserved',()=>assert.ok(current(init({guest:'A$&'})).text.includes('A$&')));
test('script delivery does not fabricate CRM facts',()=>{const s=used(obs(init({service:'Color',stylist:'Alex',availability:'Tuesday'}),'ready'));assert.equal(s.context.existingAppointment,false);assert.equal(s.context.concierge,'unknown');});
test('CJS and ESM equivalent',()=>assert.deepEqual(require('../dist/engine.cjs').createSession('x'),createSession('x')));
// Reach every objective and exhaust its bank, checking no repeats before wrap.
const routes={open:()=>init(),reconnect:()=>obs(init(),'warm'),owner:()=>obs(init(),'new'),cohost:()=>obs(init({familiarity:'cohost'}),'new'),concierge:()=>obs(used(obs(init(),'warm')),'continue'),discover:()=>obs(used(obs(init({concierge:'known'}),'warm')),'continue'),service:()=>obs(init(),'ready'),style:()=>obs(init({service:'Color'}),'ready'),time:()=>obs(init(),'timing'),booking:()=>obs(init({service:'Color',stylist:'M',availability:'Tuesday'}),'ready'),busy:()=>obs(init(),'busy'),price:()=>obs(init(),'price'),elsewhere:()=>obs(init(),'elsewhere'),complaint:()=>obs(init(),'complaint'),recovery:()=>obs(init(),'recovery_requested'),occasion:()=>obs(init(),'occasion'),booked:()=>obs(init(),'booked'),notready:()=>obs(init(),'notready'),verify:()=>obs(init(),'skeptic'),voicemail:()=>obs(init(),'voicemail'),close:()=>obs(used(obs(init({concierge:'known'}),'notready')),'continue')};
for(const entry of catalog())test('rotation exhausts '+entry.id,()=>{let s=routes[entry.id]();assert.equal(current(s).objective,entry.id);const first=current(s).text, seen=new Set();for(let i=0;i<entry.variants;i++){const x=current(s);assert.doesNotMatch(x.text,/[{}]/);assert.equal(x.objective,entry.id);assert.ok(!seen.has(x.text));seen.add(x.text);s=replace(s);}assert.equal(current(s).text,first);assert.equal(current(s).cycle,2);});

test('host controls session end',()=>{let s=obs(init(),'ready');s=dispatch(s,{type:'end'});assert.equal(current(s),null);assert.equal(s.phase,'closed');});
test('busy permits subsequent guest response',()=>{let s=used(obs(init(),'busy'));assert.equal(s.phase,'awaiting');assert.equal(current(obs(s,'ready')).objective,'service');});

test('new appointment fact suppresses queued booking discovery',()=>{let s=used(obs(init(),'ready'));s=obs(s,'continue',{existingAppointment:true});assert.deepEqual(s.queue,['booked']);});
test('host policy fields are not in reasoning state',()=>{assert.deepEqual(Object.keys(init().context).sort(),['guest','familiarity','concierge','service','stylist','availability','existingAppointment'].sort());});
