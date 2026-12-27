import test from 'node:test';
import assert from 'node:assert/strict';
import {collectRadiationMigration} from '../legacy-migration/radiation-armband.mjs';
const now=new Date(2026,11,27,12,34,56);
function mock(raw,fail=false){const calls=[];return {calls,readLocal(key){calls.push(key);if(fail)throw Error('unavailable');return raw;},readOnlyDb(){throw Error('must never call unrelated DB');}};}
test('no historic radiation state allows ordinary route, exact old key only',async()=>{
 const m=mock(null),r=await collectRadiationMigration(m,now);assert.deepEqual(r,{backups:[],hasData:false,blocked:false,notes:[]});assert.deepEqual(m.calls,['badge_system_state_v18']);
});
test('historic valid manual state shape is exported exactly in current app import format',async()=>{
 const state={header:['TEST'],rows:[['虛構']],rowStyles:[],colIdx:{},logData:[],scanHistory:[],ui:{},timestamp:1,version:'v2'};
 const m=mock(JSON.stringify(state)),r=await collectRadiationMigration(m,now);assert.equal(r.hasData,true);assert.equal(r.blocked,false);assert.deepEqual(r.backups,[{name:'輻射臂章作業狀態_20261227_123456.json',payload:state}]);assert.deepEqual(m.calls,['badge_system_state_v18']);
});
test('unknown historic JSON shapes and corrupted raw state remain recoverable but never direct import',async()=>{
 for(const raw of ['invalid',JSON.stringify({header:['TEST'],rows:{wrong:true}}),JSON.stringify({header:['TEST'],rows:[['x']],scanHistory:{wrong:true}})]){
  const r=await collectRadiationMigration(mock(raw),now);assert.equal(r.hasData,true);assert.equal(r.blocked,true);assert.deepEqual(r.backups[0].payload,{format:'radiation-v18-raw-recovery-only',source:'badge_system_state_v18',raw});assert.match(r.backups[0].name,/-recovery\.json$/u);
 }
});
test('access error and unknown storage result block redirect',async()=>{
 for(const m of [mock(null,true),mock(undefined)]){const r=await collectRadiationMigration(m,now);assert.equal(r.hasData,true);assert.equal(r.blocked,true);assert.deepEqual(r.backups,[]);}
});
