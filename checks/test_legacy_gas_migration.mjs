import test from 'node:test';import assert from 'node:assert/strict';
import {migrationDecision} from '../legacy-migration/common.mjs';
import {collectDetectorMigration,collectLeakMigration,GAS_MIGRATION_SCOPES} from '../legacy-migration/gas.mjs';
const now=()=> '2026-12-27T00:00:00.000Z';
const detector=GAS_MIGRATION_SCOPES.detector,leak=GAS_MIGRATION_SCOPES.leak;
const snapshot={gases:{TEST:{detectors:['synthetic'],papers:[],note:'synthetic'}},paper2gas:{},detectors:['synthetic'],paperCatalog:[],fieldImages:{detectors:{synthetic:['data:image/png;base64,AQID']}}};
function env(c,raw={},rows=[],error=false){const seen=[];return {seen,readLocal:k=>{seen.push(k);assert.ok([...c.keys,c.zoom].includes(k));return raw[k]??null;},readOnlyDb:async(n,s,keys)=>{assert.deepEqual([n,s,keys],[c.dbName,c.store,[c.dbKey]]);if(error)throw Error('synthetic denied');return rows;}}}
test('fresh ordinary redirects only when exact old local and database are absent; standalone stays visible',async()=>{
 for(const [c,collect] of [[detector,collectDetectorMigration],[leak,collectLeakMigration]]){
  const e=env(c);const r=await collect(e,now);assert.deepEqual(e.seen,[...c.keys,c.zoom]);
  assert.equal(r.hasData,false);assert.equal(r.blocked,false);assert.deepEqual(r.backups,[]);
  assert.equal(migrationDecision(r),'redirect');assert.equal(migrationDecision(r,true),'show');
 }
});
test('complete native detector IndexedDB snapshot wins over lite local, photos exact, raw LS aliases retained as separate backup',async()=>{
 const lite={...snapshot,fieldImages:{}};const raw={[detector.keys[0]]:JSON.stringify(lite),[detector.keys[1]]:JSON.stringify({gases:{OLD:{note:'earlier synthetic'}}}),[detector.zoom]:'115'};
 const pristine=structuredClone(snapshot);const r=await collectDetectorMigration(env(detector,raw,[{key:'full_db',value:snapshot}]),now);
 assert.equal(r.blocked,false);assert.equal(r.hasData,true);assert.equal(migrationDecision(r),'show');
 assert.deepEqual(r.backups[0].payload,{type:'gas_lookup_full_config',version:4,exportedAt:now(),db:snapshot});
 assert.deepEqual(r.backups[1].payload.entries.map(x=>[x.key,x.value]),Object.entries(raw));assert.deepEqual(snapshot,pristine);
 assert.equal(r.backups[1].payload.indexedDB,undefined);
});
test('leak full attachment JSON and source-compatible type/version retained without changing raw data',async()=>{
 const db={...snapshot,fieldAssets:{manual:[{kind:'pdf',src:'data:application/pdf;base64,AQID'}]}};const raw=JSON.stringify(db);
 const r=await collectLeakMigration(env(leak,{[leak.keys[0]]:raw}),now);
 assert.equal(r.blocked,false);assert.equal(r.backups[0].payload.type,'gas_leak_response_full_config');assert.equal(r.backups[0].payload.version,3);
 assert.deepEqual(r.backups[0].payload.db,db);assert.equal(r.backups[1].payload.entries[0].value,raw);
});
test('malformed local retained verbatim but complete IDB backup remains available; no automatic redirect',async()=>{
 const raw='{broken';const r=await collectDetectorMigration(env(detector,{[detector.keys[0]]:raw},[{key:'full_db',value:snapshot}]),now);
 assert.equal(r.blocked,true);assert.equal(migrationDecision(r),'show');assert.deepEqual(r.backups[0].payload.db,snapshot);assert.equal(r.backups[1].payload.entries[0].value,raw);
});
test('unknown IDB data is raw recovery only, no native import promotion',async()=>{
 const value={unknown:{example:'synthetic'}};const r=await collectLeakMigration(env(leak,{},[{key:'full_db',value}]),now);
 assert.equal(r.blocked,true);assert.equal(r.backups.length,1);assert.deepEqual(r.backups[0].payload.indexedDB.row.value,value);assert.equal(migrationDecision(r),'show');
});
test('unconfirmed IDB with valid local is incomplete; no silent empty and no overwrite',async()=>{
 const raw=JSON.stringify(snapshot);const r=await collectLeakMigration(env(leak,{[leak.keys[0]]:raw},[],true),now);
 assert.equal(r.blocked,true);assert.equal(r.hasData,true);assert.deepEqual(r.backups[0].payload.db,snapshot);assert.equal(migrationDecision(r),'show');
 const empty=await collectLeakMigration(env(leak,{},[],true),now);assert.equal(empty.blocked,true);assert.equal(migrationDecision(empty),'show');
});
test('nonJSON attachment is not falsely exported as lossless JSON and remains held',async()=>{
 const invalid={...snapshot,fieldAssets:{binary:new Blob(['synthetic'])}};
 const r=await collectLeakMigration(env(leak,{},[{key:'full_db',value:invalid}]),now);
 assert.equal(r.blocked,true);assert.equal(r.hasData,true);assert.deepEqual(r.backups,[]);assert.equal(migrationDecision(r),'show');
});
