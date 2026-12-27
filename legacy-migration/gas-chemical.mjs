/* Gas/chemical old-route backup adapter. It does not open files or alter storage. */
const LOCAL='gas_chemical_workflow_offline_v1',DB='gas_chemical_workflow_offline_db',STORE='app_kv',KEY='state_snapshot';
const arrays=['employees','work_orders','work_order_items','work_order_detector_points','activity_logs','point_history_dictionary'];
function snapshot(value,source){
  if(typeof value!=='string')return {source,valid:false,unrecoverable:true};
  try{
    const payload=JSON.parse(value);
    const valid=!!payload&&typeof payload==='object'&&!Array.isArray(payload)&&
      !!payload.meta&&typeof payload.meta==='object'&&!Array.isArray(payload.meta)&&
      !!payload.settings&&typeof payload.settings==='object'&&!Array.isArray(payload.settings)&&
      arrays.every(k=>Array.isArray(payload[k]));
    if(valid){
      const at=typeof payload.meta.last_saved_at==='string'?Date.parse(payload.meta.last_saved_at):NaN;
      return {source,valid:true,payload,raw:value,at:Number.isFinite(at)?at:0};
    }
  }catch{}
  return {source,valid:false,raw:value};
}
function day(now){return [now.getFullYear(),String(now.getMonth()+1).padStart(2,'0'),String(now.getDate()).padStart(2,'0')].join('');}
export async function collectGasMigration({readLocal,readOnlyDb},now=new Date()){
  const snapshots=[],notes=[];
  let blocked=false;
  try{
    const raw=readLocal(LOCAL);
    if(raw===undefined)throw Error('unexpected local snapshot response');
    if(raw!==null)snapshots.push(snapshot(raw,'localStorage'));
  }catch{blocked=true;notes.push('無法讀取舊入口的本機快照；請勿刪除舊圖示或清除瀏覽器資料。');}
  try{
    const rows=await readOnlyDb(DB,STORE,[KEY]);
    if(!Array.isArray(rows)||rows.some(r=>!r||r.key!==KEY)||rows.length>1)throw Error('unexpected snapshot response');
    if(rows.length===1&&rows[0].value!==undefined&&rows[0].value!==null)snapshots.push(snapshot(rows[0].value,'IndexedDB'));
  }catch{blocked=true;notes.push('無法確認舊入口的 IndexedDB 快照；請勿刪除舊圖示或清除資料。');}
  const valid=snapshots.filter(x=>x.valid);
  // Exact former chooser: most recent saved timestamp; a tie prefers localStorage.
  valid.sort((a,b)=>b.at-a.at||(a.source==='localStorage'?-1:1));
  const stem='offline_workflow_backup_'+day(now),backups=[];
  for(const item of valid){
    if(backups.length&&valid[0].raw===item.raw)continue;
    backups.push({name:stem+(backups.length?'-alternate-'+item.source:'')+'.json',payload:item.payload});
  }
  for(const item of snapshots.filter(x=>!x.valid)){
    blocked=true;
    if(!item.unrecoverable)backups.push({name:stem+'-recovery-'+item.source+'.json',payload:{format:'gas-workflow-raw-recovery-only',source:item.source,raw:item.raw}});
    notes.push('舊快照格式不完整；保留復原檔。復原檔不是可直接匯入的新工具備份。');
  }
  if(valid.length>1&&valid[0].raw!==valid[1].raw)notes.push('發現兩個不同的舊快照：首個為原工具依儲存時間選出的版本，另有備用快照可保留。請勿直接覆寫已有紀錄。');
  if(snapshots.length||blocked)notes.push('完整 JSON 匯入會覆蓋送氣／送化工具目前資料（不是合併）。只在確認為空白的新獨立儲存區使用，先保留原備份並核對紀錄。若新入口已顯示原資料，不需再匯入。');
  if(snapshots.length||blocked)notes.push('此備份僅包含原工具完整 JSON 可匯出的紀錄；共享資料夾的授權不包含在備份中。新入口如需要該功能，應依既有權限重新授權。');
  return {backups,hasData:snapshots.length>0||blocked,blocked,notes};
}
