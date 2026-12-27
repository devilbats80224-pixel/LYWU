import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import http from 'node:http';
import {fileURLToPath} from 'node:url';
import {webkit,devices} from 'playwright';
const root=fileURLToPath(new URL('../',import.meta.url));
const owner='https://devilbats80224-pixel.github.io';
const routes={
 f20:['f20-emergency-info-app/index.single.html',owner+'/f20-emergency-info-app/'],
 additive:['additive-record-tool/index.single.html',owner+'/additive-record-tool/'],
 chemical:['gas-chemical-workflow-app/index.single.html',owner+'/gas-chemical-workflow/'],
 radiation:['radiation-armband-v20-app/index.single.html',owner+'/radiation-armband-app/'],
 leak:['gas-leak-response-app/index.single.html',owner+'/gas-leak-response-app/index.html'],
 photo:['照片去背合成助手.html',owner+'/photo-cutout-composer/'],
 detector:['gas-detector-app/index.single.html?v=20260308a',owner+'/gas-detector-app/index.single.html'],
 construction:['general-count-v4-app/index.single.html?v=20260413b',owner+'/construction-report-organizer/']
};
const dirs=['legacy-migration/','f20-emergency-info-app/','additive-record-tool/','gas-chemical-workflow-app/','radiation-armband-v20-app/','gas-leak-response-app/','gas-detector-app/','general-count-v4-app/'];
const server=http.createServer((q,r)=>{
 let rel;try{const u=new URL(q.url,'http://127.0.0.1');if(!u.pathname.startsWith('/LYWU/'))throw Error();rel=decodeURIComponent(u.pathname.slice(6));}catch{return r.writeHead(404).end();}
 if(q.method!=='GET')return r.writeHead(404).end();
 if(rel==='__synthetic_seed__')return r.writeHead(200,{'Content-Type':'text/html; charset=utf-8'}).end('<!doctype html><html><head><title>Test only</title></head><body></body></html>');
 if(rel!=='照片去背合成助手.html'&&!dirs.some(d=>rel.startsWith(d)))return r.writeHead(404).end();
 if(!/\.(?:html|mjs|css|webmanifest|js)$/u.test(rel)||rel.split('/').some(x=>x==='..'||x==='.'||x.includes('\\')))return r.writeHead(404).end();
 const mime=rel.endsWith('.html')?'text/html':rel.endsWith('.css')?'text/css':rel.endsWith('.webmanifest')?'application/manifest+json':'text/javascript';
 try{const body=fs.readFileSync(path.join(root,rel));r.writeHead(200,{'Content-Type':mime+'; charset=utf-8','Cache-Control':'no-store'}).end(body);}catch{r.writeHead(404).end();}
});
const png='iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aL3sAAAAASUVORK5CYII=';
const chemical={meta:{last_saved_at:'2026-12-27T00:00:00Z'},settings:{sync_enabled:false},employees:[{emp_id:'TEST-ONLY'}],work_orders:[],work_order_items:[],work_order_detector_points:[],activity_logs:[],point_history_dictionary:[]};
const radiation={header:['TEST'],rows:[['SYNTHETIC']],rowStyles:[],colIdx:{},logData:[],scanHistory:[],ui:{},version:'v2'};
const config={title:'測試',activeTabId:'synthetic',tabs:[{id:'synthetic',name:'教學',source:'',uploadedHtml:'',uploadedFileName:'test.html'}]};
const additive={machines:[],additives:[],inspections:[],dosingRecords:[{record_id:'TEST',image_id:'TEST-IMAGE'}]};
const leak={gases:{TEST:{detectors:['SYNTHETIC']}},paper2gas:{},detectors:['SYNTHETIC'],paperCatalog:[],fieldImages:{detectors:{SYNTHETIC:['data:image/png;base64,'+png]}}};
const detector={gases:{TEST:{detectors:['SYNTHETIC'],papers:[],note:'synthetic'}},paper2gas:{},detectors:['SYNTHETIC'],paperCatalog:[],fieldImages:{detectors:{SYNTHETIC:['data:image/png;base64,'+png]}}};
const constructionValues=[
 ['erc_column_mapping_v1',JSON.stringify({'Site':'TEST-SITE','工程名稱及內容':'TEST-TITLE'})],
 ['erc_site_overrides_v1',JSON.stringify({'synthetic-demo-key':{site:'P2',ts:1798329600000}})],
 ['erc_filter_logic_rules_v1',JSON.stringify({'site:P2':{mode:'all',conditions:[{field:'Site',op:'equals',value:'P2'}]}})],
 ['erc_filter_button_order_v1',JSON.stringify(['site:P2','site:P1'])],
 ['erc_dept_filter_groups_v1',JSON.stringify([{id:'demo',label:'教學示範',values:['TEST']}])]
];
const fixtures={
 f20:{locals:[['f20_emergency_hub_config_v1',JSON.stringify(config)]],dbs:[{name:'f20_emergency_hub_uploads',store:'uploaded_html_by_tab',keyPath:'tabId',key:'synthetic',value:{tabId:'synthetic',uploadedHtml:'<p>TEST ONLY</p>'}}],verify:b=>{assert.equal(b.schema,'f20_emergency_hub_config');assert.equal(b.config.tabs[0].uploadedHtml,'<p>TEST ONLY</p>');assert.equal(b.config.title,'測試');}},
 additive:{locals:[],dbs:[{name:'additive-record-state-db-v1',store:'app_state',keyPath:'id',key:'state_v1',value:{id:'state_v1',payload:additive}},{name:'additive-record-image-db-v1',store:'images',keyPath:'id',key:'TEST-IMAGE',value:{id:'TEST-IMAGE',name:'TEST.png',type:'image/png',size:Buffer.from(png,'base64').length,created_at:'2026-12-27T00:00:00Z'},png}],verify:b=>{assert.deepEqual(b.state,additive);assert.equal(b.images[0].dataURL,'data:image/png;base64,'+png);}},
 additiveFallback:{route:'additive',locals:[['additive-record-offline-single.v2',JSON.stringify(additive)],['additive-img-fallback:TEST-IMAGE','data:image/png;base64,'+png],['additive-img-fallback:TEST-IMAGE:meta',JSON.stringify({id:'TEST-IMAGE',name:'TEST.png',type:'image/png',size:Buffer.from(png,'base64').length})]],dbs:[],verify:b=>{assert.deepEqual(b.state,additive);assert.equal(b.images[0].dataURL,'data:image/png;base64,'+png);}},
 chemical:{locals:[['gas_chemical_workflow_offline_v1',JSON.stringify(chemical)]],dbs:[],verify:b=>assert.deepEqual(b,chemical)},
 radiation:{locals:[['badge_system_state_v18',JSON.stringify(radiation)]],dbs:[],verify:b=>assert.deepEqual(b,radiation)},
 leak:{locals:[['gas_leak_response_page_zoom','115']],dbs:[{name:'gas_leak_response_storage_embedded_json_v2',store:'kv',key:'full_db',value:leak}],verify:b=>{assert.equal(b.type,'gas_leak_response_full_config');assert.equal(b.version,3);assert.deepEqual(b.db,leak);}},
 detector:{standalone:true,locals:[['gas_lookup_db_portable_v1',JSON.stringify({gases:{TEST:{detectors:['SYNTHETIC']}}})],['gas_lookup_page_zoom','110']],dbs:[{name:'gas_lookup_storage_v1',store:'kv',key:'full_db',value:detector}],verify:b=>{assert.equal(b.type,'gas_lookup_full_config');assert.equal(b.version,4);assert.deepEqual(b.db,detector);}},
 construction:{standalone:true,restoreURL:owner+'/construction-report-organizer/migration/',locals:[...constructionValues,['unrelated-portal-marker','TEST-KEEP']],dbs:[],verify:b=>{assert.equal(b.schema,'construction-legacy-settings-v1');assert.deepEqual(new Map(b.entries.map(x=>[x.key,x.value])),new Map(constructionValues));assert.equal(b.entries.length,constructionValues.length);}}
};
async function seed(page,base,f){
 await page.goto(base+'/LYWU/__synthetic_seed__');
 await page.evaluate(async({locals,dbs})=>{
  for(const [k,v] of locals)localStorage.setItem(k,v);
  for(const spec of dbs){
   const db=await new Promise((ok,no)=>{const r=indexedDB.open(spec.name,1);r.onupgradeneeded=()=>spec.keyPath?r.result.createObjectStore(spec.store,{keyPath:spec.keyPath}):r.result.createObjectStore(spec.store);r.onsuccess=()=>ok(r.result);r.onerror=()=>no(Error('synthetic IDB open '+spec.name+' '+(r.error?.name||'unknown')));});
   try{const data=spec.png?{...spec.value,blob:new Blob([Uint8Array.from(atob(spec.png),c=>c.charCodeAt(0))],{type:'image/png'})}:spec.value;
    await new Promise((ok,no)=>{const t=db.transaction(spec.store,'readwrite'),store=t.objectStore(spec.store),q=spec.keyPath?store.put(data):store.put(data,spec.key);q.onerror=()=>no(Error('synthetic IDB put '+spec.name+' '+(q.error?.name||'unknown')));t.oncomplete=ok;t.onerror=t.onabort=e=>no(Error('synthetic IDB write '+spec.name+' '+e.type+' '+(t.error?.name||'unknown')));});
   }finally{db.close();}
  }
 },{locals:f.locals,dbs:f.dbs});
}
async function verifyUnchanged(page,f){
 const actual=await page.evaluate(async({locals,dbs})=>{
  const out={locals:locals.map(([k])=>[k,localStorage.getItem(k)]),dbs:[]};
  for(const spec of dbs){const db=await new Promise((ok,no)=>{const r=indexedDB.open(spec.name);r.onupgradeneeded=()=>{r.transaction.abort();no(Error('missing database'));};r.onsuccess=()=>ok(r.result);r.onerror=()=>no(Error('synthetic IDB open '+spec.name+' '+(r.error?.name||'unknown')));});
   try{const value=await new Promise((ok,no)=>{const t=db.transaction(spec.store,'readonly'),store=t.objectStore(spec.store);if(store.keyPath!==(spec.keyPath||null))throw Error('synthetic IDB schema mismatch');const q=store.get(spec.key);q.onerror=()=>no(Error('synthetic IDB get '+spec.name+' '+(q.error?.name||'unknown')));t.oncomplete=()=>ok(q.result);t.onerror=t.onabort=e=>no(Error('synthetic IDB read '+spec.name+' '+e.type+' '+(t.error?.name||'unknown')));});
    if(spec.png){const bytes=Array.from(new Uint8Array(await value.blob.arrayBuffer())),{blob,...meta}=value;out.dbs.push({value:meta,bytes});}else out.dbs.push({value});
   }finally{db.close();}
  }return out;
 },{locals:f.locals,dbs:f.dbs});
 assert.deepEqual(actual.locals,f.locals);
 assert.deepEqual(actual.dbs,f.dbs.map(s=>s.png?{value:s.value,bytes:[...Buffer.from(s.png,'base64')]}:{value:s.value}));
}
async function downloaded(page,button){
 const wait=page.waitForEvent('download',{timeout:12000});await button.click();const d=await wait,stream=await d.createReadStream(),parts=[];for await(const chunk of stream)parts.push(chunk);await d.delete();return JSON.parse(Buffer.concat(parts));
}
let browser,stage='launch';
try{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port;browser=await webkit.launch();
 async function context(expected=null,standalone=false,persistent=false){
  const options={...devices['iPhone 13'],acceptDownloads:true,serviceWorkers:'block'};let profile=null,c;
  try{
   if(persistent){profile=fs.mkdtempSync(path.join(process.env.RUNNER_TEMP||os.tmpdir(),'lywu-synthetic-webkit-'));c=await webkit.launchPersistentContext(profile,options);}
   else c=await browser.newContext(options);
  }catch(e){if(profile)fs.rmSync(profile,{recursive:true,force:true});throw e;}
  if(standalone)await c.addInitScript(()=>Object.defineProperty(navigator,'standalone',{value:true}));
  let outside=0,redirects=0;
  await c.route(/^https?:/u,r=>{const u=r.request().url();if(u.startsWith(base+'/'))return r.continue();if(expected===u&&r.request().isNavigationRequest()){redirects++;return r.fulfill({status:200,contentType:'text/html',body:'<!doctype html><html><head><title>Synthetic redirect destination</title><link rel="icon" href="data:,"></head><body></body></html>'});}outside++;return r.abort();});
  return {c,close:async()=>{try{await c.close();}finally{if(profile)fs.rmSync(profile,{recursive:true,force:true});}},check:n=>{assert.equal(outside,0);assert.equal(redirects,n);}};
 }
 for(const [name,[route,target]] of Object.entries(routes)){stage='empty-'+name;const {c,check,close}=await context(target);try{const p=await c.newPage();await p.goto(base+'/LYWU/'+encodeURI(route));await p.waitForURL(target,{timeout:12000});check(1);}finally{await close();}}
 stage='standalone-empty';{const {c,check,close}=await context(null,true);try{const p=await c.newPage();await p.goto(base+'/LYWU/'+routes.radiation[0]);await p.locator('#current-link[href]').waitFor();assert.equal(await p.locator('#current-link').getAttribute('href'),routes.radiation[1]);assert.ok(p.url().startsWith(base));check(0);}finally{await close();}}
 for(const [name,f] of Object.entries(fixtures)){stage='backup-'+name+'-seed';const {c,check,close}=await context(null,f.standalone===true,name==='additive');const target=routes[f.route||name];try{const p=await c.newPage();await seed(p,base,f);stage='backup-'+name+'-open';await p.goto(base+'/LYWU/'+target[0]);await p.locator('#current-link[href]').waitFor({timeout:12000});assert.equal(await p.locator('#current-link').getAttribute('href'),target[1]);if(f.restoreURL)assert.equal(await p.locator('#backups a').getAttribute('href'),f.restoreURL);stage='backup-'+name+'-download';const b=await downloaded(p,p.locator('#backups button').first());stage='backup-'+name+'-compare';f.verify(b);stage='backup-'+name+'-unchanged';await verifyUnchanged(p,f);assert.ok(p.url().startsWith(base));check(0);}finally{await close();}}
 stage='damaged-radiation';{const {c,check,close}=await context();try{const f={locals:[['badge_system_state_v18','TEST damaged JSON']],dbs:[]};const p=await c.newPage();await seed(p,base,f);await p.goto(base+'/LYWU/'+routes.radiation[0]);const b=await downloaded(p,p.locator('#backups button').first());assert.equal(b.format,'radiation-v18-raw-recovery-only');assert.equal(b.raw,'TEST damaged JSON');await verifyUnchanged(p,f);assert.ok(p.url().startsWith(base));check(0);}finally{await close();}}
 console.log(JSON.stringify({legacyActualBrowser:'verified',emptyRoutes:8,standaloneEmptyHeld:1,localBackupRoutes:8,corruptRecoveryHeld:1,externalRequests:0,syntheticOnly:true}));
}catch(e){console.error(JSON.stringify({stage:'legacy-actual-browser-held',firstFailure:stage,error:e.name,detail:String(e.message).split('\n')[0].slice(0,180)}));process.exitCode=1;}finally{await browser?.close();server.closeAllConnections();if(server.listening)await new Promise(r=>server.close(r));}
