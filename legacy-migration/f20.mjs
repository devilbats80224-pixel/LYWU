export const F20_KEY='f20_emergency_hub_config_v1';
export async function collectF20Migration({readLocal,readOnlyDb},now=()=>new Date().toISOString()){
 let raw=null,uploads=[],bad=false;const notes=[],backups=[];
 try{raw=readLocal(F20_KEY);}catch{bad=true;notes.push('無法讀取舊設定。');}
 try{uploads=await readOnlyDb('f20_emergency_hub_uploads','uploaded_html_by_tab');}catch{bad=true;notes.push('無法讀取上傳 HTML；尚未完成備份。');}
 let config=null;try{if(raw!==null)config=JSON.parse(raw);}catch{bad=true;}
 const valid=config&&typeof config.title==='string'&&typeof config.activeTabId==='string'&&Array.isArray(config.tabs)&&config.tabs.length>0&&config.tabs.every(t=>t&&typeof t.id==='string'&&t.id&&typeof t.name==='string'&&typeof t.source==='string'&&(t.uploadedHtml===undefined||typeof t.uploadedHtml==='string')&&(t.uploadedFileName===undefined||typeof t.uploadedFileName==='string'))&&new Set(config.tabs.map(t=>t.id)).size===config.tabs.length&&config.tabs.some(t=>t.id===config.activeTabId);
 const seen=new Set(),mapped=new Map();
 for(const r of uploads){const v=r?.value;if(!v||typeof r.key!=='string'||r.key!==v.tabId||typeof v.uploadedHtml!=='string'||seen.has(r.key)){bad=true;continue;}seen.add(r.key);mapped.set(r.key,v.uploadedHtml);}
 if(valid){const ids=new Set(config.tabs.map(t=>t.id));for(const id of mapped.keys())if(!ids.has(id))bad=true;
  const tabs=config.tabs.map(t=>{const idb=mapped.get(t.id)||'',local=t.uploadedHtml||'';if(idb&&local&&idb!==local)bad=true;return {...t,uploadedHtml:local||idb,uploadedFileName:t.uploadedFileName||''};});
  backups.push({name:'緊急應變_舊版設定.json',payload:{schema:'f20_emergency_hub_config',version:1,exportedAt:now(),config:{title:config.title,activeTabId:config.activeTabId,tabs}}});
  notes.push('在新版「匯入設定」選擇此 JSON，核對分頁與上傳 HTML。原先同網域資料已顯示時不用匯入。');
 }else if(raw!==null||uploads.length){bad=true;notes.push('部分設定無法確定格式；不要將復原原始快照當作新版設定匯入。');}
 if(bad&&(raw!==null||uploads.length))backups.push({name:'緊急應變_原始資料復原.json',payload:{schema:'legacy-f20-recovery-v1',rawConfig:raw,uploads}});
 return {hasData:raw!==null||uploads.length>0||bad,blocked:bad,backups,notes};
}
