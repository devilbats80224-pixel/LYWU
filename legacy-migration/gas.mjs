const DETECTOR=Object.freeze({title:'氣體偵測器',keys:Object.freeze(['gas_lookup_db_portable_v1','gas_lookup_db_portable','gas_lookup_db_portable_v0','gas_leak_response_db_portable','gas_leak_response_db_portable_v0','gas_lookup_db','gas_lookup_data','gas_lookup_backup']),zoom:'gas_lookup_page_zoom',dbName:'gas_lookup_storage_v1',store:'kv',dbKey:'full_db',type:'gas_lookup_full_config',version:4});
const LEAK=Object.freeze({title:'氣體洩漏應變',keys:Object.freeze(['gas_leak_response_db_embedded_json_v2']),zoom:'gas_leak_response_page_zoom',dbName:'gas_leak_response_storage_embedded_json_v2',store:'kv',dbKey:'full_db',type:'gas_leak_response_full_config',version:3});
export const GAS_MIGRATION_SCOPES=Object.freeze({detector:DETECTOR,leak:LEAK});
const plain=v=>v!==null&&typeof v==='object'&&(Object.getPrototypeOf(v)===Object.prototype||Object.getPrototypeOf(v)===null);
const own=(v,k)=>Object.getOwnPropertyDescriptor(v??{},k)?.value;
function exactJSON(value){
 const seen=new Set(),stack=[value];
 while(stack.length){
  const v=stack.pop();
  if(v===null||typeof v==='string'||typeof v==='boolean'||(typeof v==='number'&&Number.isFinite(v)))continue;
  if(!plain(v)&&!Array.isArray(v))return false;
  if(seen.has(v))continue;seen.add(v);
  const ds=Object.getOwnPropertyDescriptors(v),keys=Reflect.ownKeys(ds);
  if(Array.isArray(v)&&(Object.keys(v).length!==v.length))return false;
  for(const k of keys){
   if(Array.isArray(v)&&k==='length')continue;
   const d=ds[k];if(typeof k!=='string'||!d.enumerable||!Object.hasOwn(d,'value'))return false;
   if(Array.isArray(v)&&(!/^(0|[1-9]\d*)$/.test(k)||Number(k)>=v.length))return false;
   stack.push(d.value);
  }
 }
 try{return typeof JSON.stringify(value)==='string';}catch{return false;}
}
function nativeDb(value){
 if(!exactJSON(value)||!plain(value))return null;
 const type=own(value,'type');
 const db=(type===DETECTOR.type||type===LEAK.type)&&own(value,'db')!==undefined?own(value,'db'):value;
 if(!plain(db)||!plain(own(db,'gases')))return null;
 for(const k of ['paper2gas','fieldImages','fieldAssets','detectorImages'])if(Object.hasOwn(db,k)&&!plain(own(db,k)))return null;
 for(const k of ['detectors','paperCatalog'])if(Object.hasOwn(db,k)&&!Array.isArray(own(db,k)))return null;
 // Unrecognized reserved property names are raw recovery only, not an automatically importable file.
 const stack=[db],seen=new Set();
 while(stack.length){const v=stack.pop();if(v===null||typeof v!=='object'||seen.has(v))continue;seen.add(v);
  for(const k of Object.keys(v)){if(k==='__proto__'||k==='constructor'||k==='prototype')return null;stack.push(own(v,k));}}
 return db;
}
export async function collectGasMigration(kind,{readLocal,readOnlyDb},now=()=>new Date().toISOString()){
 const c=GAS_MIGRATION_SCOPES[kind];if(!c)throw Error('Unrecognized migration scope');
 let bad=false,idbRead=false,idbPresent=false,full=null,idbRecovery=null,zoom=null;
 const rawLocal=[],validLocal=[],notes=[],backups=[];
 for(const key of c.keys){
  try{
   const raw=readLocal(key);if(raw===null)continue;
   if(typeof raw!=='string'){bad=true;continue;}
   rawLocal.push({key,value:raw});
   let value;try{value=JSON.parse(raw);}catch{bad=true;continue;}
   const db=nativeDb(value);if(db)validLocal.push({key,db});else bad=true;
  }catch{bad=true;notes.push('部分本機設定無法讀取，未清除任何資料。');}
 }
 try{const value=readLocal(c.zoom);if(value!==null){if(typeof value==='string')zoom={key:c.zoom,value};else bad=true;}}catch{bad=true;}
 try{
  const rows=await readOnlyDb(c.dbName,c.store,[c.dbKey]);idbRead=true;
  if(!Array.isArray(rows)||rows.length>1){bad=true;idbPresent=true;}
  else if(rows.length===1){
   idbPresent=true;const row=rows[0];
   if(!row||row.key!==c.dbKey||!Object.hasOwn(row,'value'))bad=true;
   else{
    const value=own(row,'value');full=nativeDb(value);
    if(!full){bad=true;if(exactJSON(value))idbRecovery={key:c.dbKey,value};else notes.push('舊完整資料不是可無損序列化的 JSON；未刪除或假裝已完整備份。');}
   }
  }
 }catch{bad=true;notes.push('無法確認完整 IndexedDB；本機資料未清除。');}
 const chosen=full||validLocal[0]?.db||null;
 if(chosen){
  backups.push({name:c.title+'_舊版設定.json',payload:{type:c.type,version:c.version,exportedAt:now(),db:chosen}});
  if(full)notes.push('完整 IndexedDB 設定含附件及照片，優先下載此檔。在新版資料已顯示時不必匯入。');
  else notes.push('此檔來自舊版本機文字設定；可能沒有另存於 IndexedDB 的完整附件，請先核對。');
  notes.push('若新版沒有原資料，可用「匯入並覆蓋」選擇設定 JSON，先保留新版備份並確認後再操作。');
 }
 if(rawLocal.length||zoom||idbRecovery){
  backups.push({name:c.title+'_原始本機資料復原.json',payload:{schema:'legacy-gas-raw-recovery-v1',tool:kind,entries:[...rawLocal,...(zoom?[zoom]:[])],...(idbRecovery?{indexedDB:{name:c.dbName,store:c.store,row:idbRecovery}}:{})}});
  notes.push('原始資料復原檔僅供保留來源，不是新版可直接匯入的設定檔。');
 }
 if(!idbRead||bad)notes.push('舊資料狀態尚未全部確認，請保留原瀏覽器資料，不要清除設定。');
 return {hasData:bad||idbPresent||rawLocal.length>0||zoom!==null,blocked:bad,backups,notes};
}
export const collectDetectorMigration=(env,now)=>collectGasMigration('detector',env,now);
export const collectLeakMigration=(env,now)=>collectGasMigration('leak',env,now);
