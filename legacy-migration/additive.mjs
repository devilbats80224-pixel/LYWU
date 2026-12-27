const STATE_KEY='additive-record-offline-single.v2',META_PREFIX='additive-record-meta.v2.',IMAGE_PREFIX='additive-img-fallback:';
const stateValid=s=>s&&typeof s==='object'&&!Array.isArray(s)&&['dosingRecords','inspections','machines','additives'].every(k=>Array.isArray(s[k]));
const ids=state=>[...new Set(state.dosingRecords.map(r=>r?.image_id).filter(id=>typeof id==='string'&&id.trim()))];
async function blobData(blob){if(!(blob instanceof Blob))throw Error('image missing');const a=new Uint8Array(await blob.arrayBuffer());let out='';for(let i=0;i<a.length;i+=16384)out+=String.fromCharCode(...a.subarray(i,i+16384));return 'data:'+blob.type+';base64,'+btoa(out);}
export async function collectAdditiveMigration({readLocal,readLocalKeys,readOnlyDb},now=()=>new Date().toISOString()){
 let legacyRaw=null,idb=null,idbRaw=null,bad=false;const meta=[],backups=[],notes=[],states=[],recoverImages=[];
 try{legacyRaw=readLocal(STATE_KEY);}catch{bad=true;}
 try{const rows=await readOnlyDb('additive-record-state-db-v1','app_state',['state_v1']);if(rows.length===1&&rows[0].key==='state_v1'&&rows[0].value?.id==='state_v1'){idbRaw=rows[0].value;idb=idbRaw.payload;if(idb==null)bad=true;}else if(rows.length){idbRaw=rows;bad=true;}}catch{bad=true;}
 let legacy=null;try{if(legacyRaw!==null)legacy=JSON.parse(legacyRaw);}catch{bad=true;}
 if(idb!==null){if(stateValid(idb))states.push(['IndexedDB',idb]);else bad=true;}
 if(legacyRaw!==null){if(stateValid(legacy)){if(!states.some(x=>JSON.stringify(x[1])===JSON.stringify(legacy)))states.push(['LocalStorage',legacy]);}else bad=true;}
 // Exact scoped metadata/drafts only. No unrelated same-origin values.
 try{for(const key of await readLocalKeys(META_PREFIX)){if(typeof key!=='string'||!key.startsWith(META_PREFIX))throw Error('foreign');const value=readLocal(key);if(value!==null)meta.push({key,value});}}catch{bad=true;}
 const requiredIds=[...new Set(states.flatMap(x=>ids(x[1])))],imageMap=new Map(),imageIds=new Set(requiredIds);
 // Do not declare the old store empty if orphaned uploaded images exist.
 // Preserve all exact app-scoped pictures; native backups use referenced
 // IDs only, while orphan/alternate bytes stay in a labelled recovery file.
 try{for(const row of await readOnlyDb('additive-record-image-db-v1','images')){const v=row.value;if(typeof row.key!=='string'||v?.id!==row.key||imageMap.has(row.key))throw Error('image identity');const dataURL=await blobData(v.blob);imageIds.add(v.id);imageMap.set(v.id,{id:v.id,name:v.name,type:v.type,size:v.size,created_at:v.created_at,dataURL});}}catch{bad=true;}
 try{for(const key of await readLocalKeys(IMAGE_PREFIX)){if(typeof key!=='string'||!key.startsWith(IMAGE_PREFIX))throw Error('foreign');const id=key.slice(IMAGE_PREFIX.length).replace(/:meta$/u,'');if(id)imageIds.add(id);}}catch{bad=true;}
 for(const id of imageIds){
  let data=null,mraw=null;try{data=readLocal(IMAGE_PREFIX+id);mraw=readLocal(IMAGE_PREFIX+id+':meta');}catch{bad=true;}
  if(data!==null){let m={};try{m=JSON.parse(mraw||'{}');}catch{bad=true;}
   if(typeof data!=='string'||!/^data:[^,]*;base64,/u.test(data)){bad=true;recoverImages.push({id,data,meta:mraw});continue;}
   const fallback={id,name:m.name||'image',type:m.type||'image/*',size:m.size||0,created_at:m.created_at||'',dataURL:data};
   if(!imageMap.has(id))imageMap.set(id,fallback);
   else if(imageMap.get(id).dataURL!==data){bad=true;recoverImages.push({id,data,meta:mraw});}
  }
 }
 for(const [id,item]of imageMap)if(!requiredIds.includes(id)){bad=true;recoverImages.push({id,orphan:item});}
 for(const [kind,state]of states){const required=ids(state),images=required.map(id=>imageMap.get(id)).filter(Boolean);
  if(images.length!==required.length){bad=true;notes.push('部分舊圖片未能讀取；此備份保留已取得的紀錄及圖片，並非完整圖片復原。');}
  backups.push({name:'添加劑_'+kind+'_舊版JSON備份.json',payload:{backup_version:'2.0.0-offline-single',exported_at:now(),mode:'offline-single-html',scope:'all',state,images}});
 }
 if(states.length>1)notes.push('找到不同的舊版主資料與備援資料，已分開保留；原程式優先使用 IndexedDB，請核對後才在新版匯入，不要任意覆蓋。');
 if(meta.length||bad&&(legacyRaw!==null||idbRaw!==null||recoverImages.length)){
  backups.push({name:'添加劑_舊版原始資料復原.json',payload:{schema:'legacy-additive-recovery-v1',legacyRaw,idbState:idb,idbRaw,meta,alternateImages:recoverImages}});
  notes.push('原始復原檔保留草稿與其他本機設定，不是新版的正常備份匯入格式。');
 }
 if(states.length)notes.push('新版使用「匯出／匯入 JSON 備份」的現有匯入功能；先核對同網域已有紀錄，必要時使用合併匯入並驗證圖片。');
 return {hasData:legacyRaw!==null||idbRaw!==null||imageMap.size>0||meta.length>0||bad,blocked:bad,notes,backups};
}
