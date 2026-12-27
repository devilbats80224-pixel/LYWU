/* Read-only fallback for the exact retired radiation v18 browser storage key.
 * The current app does not automatically load or save this key. */
const KEY='badge_system_state_v18';
function stamp(now){return [now.getFullYear(),String(now.getMonth()+1).padStart(2,'0'),String(now.getDate()).padStart(2,'0')].join('')+'_'+[now.getHours(),now.getMinutes(),now.getSeconds()].map(n=>String(n).padStart(2,'0')).join('');}
function record(value){return value!==null&&typeof value==='object'&&!Array.isArray(value);}
function valid(state){
  return record(state)&&Array.isArray(state.header)&&state.header.every(x=>typeof x==='string')&&
    Array.isArray(state.rows)&&state.rows.every(Array.isArray)&&
    ['rowStyles','logData','scanHistory'].every(k=>!Object.hasOwn(state,k)||Array.isArray(state[k]))&&
    ['colIdx','ui'].every(k=>!Object.hasOwn(state,k)||record(state[k]));
}
export async function collectRadiationMigration({readLocal},now=new Date()){
  const backups=[],notes=[];let raw;
  try{raw=readLocal(KEY);if(raw!==null&&typeof raw!=='string')throw Error('unexpected storage response');}
  catch{return {backups,hasData:true,blocked:true,notes:['無法確認舊臂章儲存區。請勿清除瀏覽器資料或刪除舊圖示；若已有手動 JSON／Excel 檔，請先保留。']};}
  if(raw===null)return {backups,hasData:false,blocked:false,notes};
  const stem='輻射臂章作業狀態_'+stamp(now);
  try{
    const payload=JSON.parse(raw);
    if(!valid(payload))throw Error('unsupported historic shape');
    backups.push({name:stem+'.json',payload});
    notes.push('保留了舊版可能遺留的本機狀態。新版仍以手動 JSON／Excel 匯入匯出為主，不會自動載入此舊快照。請先備份，再在新版使用狀態檔並核對人員、條碼與紀錄；若已有名單，請依畫面確認合併或覆蓋。');
    notes.push('此快照只代表舊本機儲存區，不包括尚未手動匯出的編輯中資料。舊分頁若仍有未匯出的工作，先留在原分頁匯出。');
    return {backups,hasData:true,blocked:false,notes};
  }catch{
    backups.push({name:stem+'-recovery.json',payload:{format:'radiation-v18-raw-recovery-only',source:KEY,raw}});
    notes.push('此舊快照格式無法確認。請下載復原檔保留，不可當作新版狀態檔直接匯入；也請保留原手動 JSON／Excel 檔。');
    return {backups,hasData:true,blocked:true,notes};
  }
}
