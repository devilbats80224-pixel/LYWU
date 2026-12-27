import test from 'node:test';import assert from 'node:assert/strict';
import {migrationDecision,readOnlyDb} from '../legacy-migration/common.mjs';
import {collectF20Migration,F20_KEY} from '../legacy-migration/f20.mjs';
import {collectAdditiveMigration} from '../legacy-migration/additive.mjs';
const now=()=> '2026-12-27T00:00:00.000Z';
test('known empty redirect only in ordinary context; standalone and uncertain show',()=>{
 assert.equal(migrationDecision({hasData:false,blocked:false,backups:[]}), 'redirect');
 assert.equal(migrationDecision({hasData:false,blocked:false,backups:[]},true),'show');
 assert.equal(migrationDecision({hasData:false,blocked:true,backups:[]}),'show');
 assert.equal(migrationDecision({hasData:true,backups:[]}), 'show');
});
test('F20 native backup retains exact synthetic uploaded HTML, source and original local state unchanged',async()=>{
 const raw=JSON.stringify({title:'測試',activeTabId:'synthetic',tabs:[{id:'synthetic',name:'教學',source:'https://example.invalid/',uploadedHtml:'',uploadedFileName:'demo.html'}]});
 const html='<p>Synthetic</p>';const r=await collectF20Migration({readLocal:k=>{assert.equal(k,F20_KEY);return raw;},readOnlyDb:async(n,s)=>{assert.deepEqual([n,s],['f20_emergency_hub_uploads','uploaded_html_by_tab']);return [{key:'synthetic',value:{tabId:'synthetic',uploadedHtml:html}}];}},now);
 assert.equal(r.blocked,false);assert.equal(r.backups[0].payload.config.tabs[0].uploadedHtml,html);assert.equal(r.backups[0].payload.config.tabs[0].source,'https://example.invalid/');assert.equal(JSON.parse(raw).tabs[0].uploadedHtml,'');
 const bad=await collectF20Migration({readLocal:()=>raw,readOnlyDb:async()=>[{key:'foreign',value:{tabId:'foreign',uploadedHtml:'orphan'}}]},now);assert.equal(bad.blocked,true);assert.equal(bad.backups.at(-1).payload.uploads[0].value.uploadedHtml,'orphan');
});
test('additive exact synthetic IDB state/image JSON, alternate local data and raw draft kept',async()=>{
 const state={machines:[],additives:[],inspections:[],dosingRecords:[{id:'a',image_id:'img'}]},other={...state,dosingRecords:[]};const png=new Blob([Uint8Array.of(1,2,3)],{type:'image/png'});
 const map=new Map([['additive-record-offline-single.v2',JSON.stringify(other)],['additive-record-meta.v2.autosave_draft_entry','draft']]);
 const r=await collectAdditiveMigration({readLocal:k=>map.get(k)??null,readLocalKeys:prefix=>prefix==='additive-record-meta.v2.'?['additive-record-meta.v2.autosave_draft_entry']:[],readOnlyDb:async(n,s,keys)=>n==='additive-record-state-db-v1'?[{key:'state_v1',value:{id:'state_v1',payload:state}}]:[{key:'img',value:{id:'img',blob:png,type:'image/png',size:3,name:'test'}}]},now);
 assert.equal(r.blocked,false);assert.deepEqual(r.backups[0].payload.state,state);assert.equal(r.backups[0].payload.images[0].dataURL,'data:image/png;base64,AQID');assert.deepEqual(r.backups[1].payload.state,other);assert.equal(r.backups[2].payload.meta[0].value,'draft');
});

test('readonly old database absence aborts creation and existing keyed data uses only readonly transaction',async()=>{
 let aborted=false;
 const absent={open(){const r={transaction:{abort(){aborted=true;queueMicrotask(()=>r.onerror());}},error:new Error('AbortError')};queueMicrotask(()=>r.onupgradeneeded({oldVersion:0}));return r;}};
 assert.deepEqual(await readOnlyDb('old','store',['key'],absent),[]);assert.equal(aborted,true);
 let closed=false,mode=null;
 const db={objectStoreNames:{contains:k=>k==='store'},close(){closed=true;},transaction(name,m){
  mode=m;const tx={};tx.objectStore=()=>({get(k){const q={result:{data:k}};queueMicrotask(()=>{q.onsuccess();queueMicrotask(()=>tx.oncomplete());});return q;}});return tx;
 }};
 const present={open(){const r={result:db};queueMicrotask(()=>r.onsuccess());return r;}};

 assert.deepEqual(await readOnlyDb('old','store',['key'],present),[{key:'key',value:{data:'key'}}]);assert.equal(mode,'readonly');assert.equal(closed,true);
});
test('orphan additive picture never redirects as no data and is preserved locally',async()=>{
 const png=new Blob([Uint8Array.of(4,5,6)],{type:'image/png'});
 const r=await collectAdditiveMigration({readLocal:()=>null,readLocalKeys:()=>[],readOnlyDb:async n=>n==='additive-record-state-db-v1'?[]:[{key:'orphan',value:{id:'orphan',blob:png,type:'image/png',size:3}}]},now);
 assert.equal(r.hasData,true);assert.equal(r.blocked,true);assert.equal(r.backups[0].payload.alternateImages[0].orphan.dataURL,'data:image/png;base64,BAUG');assert.equal(migrationDecision(r),'show');
});
