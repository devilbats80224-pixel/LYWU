import test from 'node:test';
import assert from 'node:assert/strict';
import {collectGasMigration} from '../legacy-migration/gas-chemical.mjs';
const now=new Date(2026,11,27,12);
function state(id,at='2026-12-27T00:00:00Z'){return {meta:{last_saved_at:at},settings:{sync_enabled:false},employees:[{emp_id:id,name:'虛構測試'}],work_orders:[],work_order_items:[],work_order_detector_points:[],activity_logs:[],point_history_dictionary:[]};}
function mocks(local,db,{localFail=false,dbFail=false}={}){
 const calls=[];
 return {calls,readLocal(key){calls.push(['local',key]);if(localFail)throw Error('closed');return local;},async readOnlyDb(name,store,keys){calls.push(['db',name,store,keys]);if(dbFail)throw Error('closed');return db;}};
}
const calls=[['local','gas_chemical_workflow_offline_v1'],['db','gas_chemical_workflow_offline_db','app_kv',['state_snapshot']]];
const row=value=>[{key:'state_snapshot',value}];
test('known no-data uses only exact two original source reads',async()=>{
 const m=mocks(null,[]);assert.deepEqual(await collectGasMigration(m,now),{backups:[],hasData:false,blocked:false,notes:[]});assert.deepEqual(m.calls,calls);
});
test('existing local-only state and its settings remain exact in original import-compatible JSON shape',async()=>{
 const original=state('TEST-LOCAL'),raw=JSON.stringify(original),m=mocks(raw,[]);const r=await collectGasMigration(m,now);
 assert.equal(r.hasData,true);assert.equal(r.blocked,false);assert.deepEqual(r.backups,[{name:'offline_workflow_backup_20261227.json',payload:original}]);assert.deepEqual(m.calls,calls);assert.match(r.notes.join(' '),/不是合併/u);
});
test('newer IDB first, distinct alternate preserved; exact tie uses local; duplicate only one',async()=>{
 const a=state('TEST-LOCAL','2026-12-27T01:00:00Z'),b=state('TEST-IDB','2026-12-27T02:00:00Z');
 let r=await collectGasMigration(mocks(JSON.stringify(a),row(JSON.stringify(b))),now);
 assert.deepEqual(r.backups.map(x=>x.payload),[b,a]);assert.match(r.backups[1].name,/-alternate-localStorage\.json$/u);
 b.meta.last_saved_at=a.meta.last_saved_at;r=await collectGasMigration(mocks(JSON.stringify(a),row(JSON.stringify(b))),now);assert.deepEqual(r.backups.map(x=>x.payload),[a,b]);
 r=await collectGasMigration(mocks(JSON.stringify(a),row(JSON.stringify(a))),now);assert.equal(r.backups.length,1);
});
test('invalid storage and missing access hold route and preserve independently valid snapshot',async()=>{
 const good=state('TEST-IDB'),bad='not a complete JSON record';let r=await collectGasMigration(mocks(bad,row(JSON.stringify(good))),now);
 assert.equal(r.hasData,true);assert.equal(r.blocked,true);assert.deepEqual(r.backups[0].payload,good);assert.deepEqual(r.backups[1].payload,{format:'gas-workflow-raw-recovery-only',source:'localStorage',raw:bad});
 r=await collectGasMigration(mocks(null,row(JSON.stringify(good)),{localFail:true}),now);assert.equal(r.blocked,true);assert.deepEqual(r.backups[0].payload,good);
 r=await collectGasMigration(mocks(null,[],{dbFail:true}),now);assert.equal(r.hasData,true);assert.equal(r.blocked,true);assert.deepEqual(r.backups,[]);
 r=await collectGasMigration(mocks(undefined,[]),now);assert.equal(r.blocked,true);
});
test('unrelated record keys and unsupported structured storage stay held, never exported as complete current state',async()=>{
 let r=await collectGasMigration(mocks(null,[{key:'other',value:'invented'}]),now);assert.equal(r.blocked,true);assert.deepEqual(r.backups,[]);
 r=await collectGasMigration(mocks(null,row({untrusted:'structured'})),now);assert.equal(r.blocked,true);assert.deepEqual(r.backups,[]);
});
