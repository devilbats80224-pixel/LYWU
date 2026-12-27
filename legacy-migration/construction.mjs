export const CONSTRUCTION_KEYS=Object.freeze([
 'erc_column_mapping_v1','erc_site_overrides_v1','erc_site_overrides','erc_filter_logic_rules_v1','erc_filter_button_order_v1','erc_dept_filter_groups_v1','erc_site_rules_v4','erc_header_height_px','erc_header_height_user','erc_zoom_pct','erc_gap_debug',...Array.from({length:8},(_,i)=>'erc_permit_rules_v'+(i+1))
]);
export async function collectConstructionMigration({readLocal},now=()=>new Date().toISOString()){
 const entries=[],notes=[];let blocked=false;
 for(const key of CONSTRUCTION_KEYS){try{const value=readLocal(key);if(value!==null){if(typeof value!=='string')throw Error('invalid');entries.push({key,value});}}catch{blocked=true;}}
 if(blocked)notes.push('部分設定無法讀取，已知設定另行備份，不能宣稱全部完成。');
 if(entries.length)notes.push('新版「舊版設定還原」可讀取完整設定備份；只寫入空白欄位或完全相同的設定，遇到新版不同值會停止。不必重複匯入同網域已可使用的資料。原報表與尚未儲存的畫面不在本機設定檔內。');
 return {hasData:entries.length>0||blocked,blocked,notes,backups:entries.length?[{name:'施工整理_舊版完整設定.json',payload:{schema:'construction-legacy-settings-v1',exportedAt:now(),entries}}]:[]};
}
