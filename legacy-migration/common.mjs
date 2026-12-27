// Local-only, read-only legacy migration. Unknown storage is never empty.
const own=(value,key)=>Object.getOwnPropertyDescriptor(value??{},key)?.value;
export const readLocal=key=>localStorage.getItem(key);
export function readLocalKeys(prefix){
 if(typeof prefix!=='string'||prefix.length<8)throw Error('Invalid storage scope');
 const out=[];for(let i=0;i<localStorage.length;i++){const key=localStorage.key(i);if(typeof key==='string'&&key.startsWith(prefix))out.push(key);}
 return [...new Set(out)].sort();
}
export function readOnlyDb(name,store,keys=null,dbFactory=globalThis.indexedDB){
 if(!dbFactory||typeof name!=='string'||typeof store!=='string'||(keys!==null&&(!Array.isArray(keys)||keys.length>10000||new Set(keys).size!==keys.length||keys.some(k=>typeof k!=='string'&&typeof k!=='number'))))return Promise.reject(Error('IndexedDB 不可讀取'));
 return new Promise((resolve,reject)=>{
  let absent=false,finished=false,db=null;
  const end=(ok,value)=>{if(finished)return;finished=true;try{db?.close();}catch{};ok?resolve(value):reject(value instanceof Error?value:Error('IndexedDB 讀取失敗'));};
  let req;try{req=dbFactory.open(name);}catch(e){end(false,e);return;}
  req.onupgradeneeded=e=>{absent=e.oldVersion===0;try{req.transaction.abort();}catch{}};
  req.onblocked=()=>end(false,Error('其他分頁阻擋本機讀取'));
  req.onerror=()=>absent?end(true,[]):end(false,req.error);
  req.onsuccess=()=>{
   db=req.result;if(finished){db.close();return;}if(absent){end(false,Error('未確認空資料庫'));return;}
   try{
    if(!db.objectStoreNames.contains(store)){end(false,Error('舊資料庫格式不符'));return;}
    const tx=db.transaction(store,'readonly'),os=tx.objectStore(store),rows=[];
    tx.oncomplete=()=>end(true,rows);tx.onerror=()=>end(false,tx.error);tx.onabort=()=>end(false,tx.error);
    const push=(key,value)=>{if(rows.length>=10000){tx.abort();end(false,Error('資料筆數過多，尚未完整備份'));return;}rows.push({key,value});};
    if(keys!==null){for(const key of keys){const q=os.get(key);q.onsuccess=()=>{if(q.result!==undefined)push(key,q.result);};q.onerror=()=>end(false,q.error);}}
    else{const q=os.openCursor();q.onsuccess=()=>{const cur=q.result;if(cur){push(cur.key,cur.value);if(!finished)cur.continue();}};q.onerror=()=>end(false,q.error);}
   }catch(e){end(false,e);}
  };
 });
}
export function downloadBackup({name,payload}){
 if(typeof name!=='string'||!name.endsWith('.json')||/[\\/\x00-\x1f]/u.test(name))throw Error('不合法備份名稱');
 const blob=new Blob([JSON.stringify(payload,null,2)],{type:'application/json;charset=utf-8'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),15000);
}
export function migrationDecision(result,standalone=false){return !standalone&&result?.hasData===false&&result?.blocked!==true&&Array.isArray(result?.backups)&&result.backups.length===0?'redirect':'show';}
export async function mountMigration({title,currentURL,restoreURL=null,collect}){
 const node=id=>{const xs=document.querySelectorAll('#'+id);if(xs.length!==1)throw Error('遷移頁結構錯誤');return xs[0];};
 const status=node('status'),backups=node('backups'),notes=node('notes'),link=node('current-link');
 if(typeof title!=='string'||typeof collect!=='function')throw Error('遷移資料錯誤');
 const current=new URL(currentURL);if(current.protocol!=='https:'||current.origin!=='https://devilbats80224-pixel.github.io'||current.username||current.password||current.search||current.hash)throw Error('未核准新版入口');
 const standalone=navigator.standalone===true||matchMedia('(display-mode: standalone)').matches;
 status.textContent='正在唯讀檢查這個瀏覽器的舊資料…';
 let result;
 try{result=await collect({readLocal,readLocalKeys,readOnlyDb});}catch{result={hasData:true,blocked:true,backups:[],notes:['無法完整讀取舊版資料；未清除任何資料。請關閉其他舊分頁後重新開啟。']};}
 if(!result||typeof result.hasData!=='boolean'||!Array.isArray(result.backups))result={hasData:true,blocked:true,backups:[],notes:['資料狀態不明，未進行自動轉移。']};
 if(migrationDecision(result,standalone)==='redirect'){location.replace(current.href);return;}
 status.textContent=result.blocked?'舊資料尚未確認完整。請先保存可匯出的備份；舊資料未刪除。':result.hasData?'找到本機舊資料。先下載備份並確認檔案存在，再前往新版。':'這個瀏覽器未找到舊資料。';
 const addNote=text=>{if(typeof text!=='string')return;const li=document.createElement('li');li.textContent=text;notes.append(li);};
 addNote('請先讓其他舊分頁完成儲存並關閉，再重開本頁取得最新本機快照。備份檔不會上傳。');
 for(const n of result.notes??[])addNote(n);
 for(const backup of result.backups){const b=document.createElement('button');b.type='button';b.textContent='下載 '+backup.name;b.addEventListener('click',()=>{try{downloadBackup(backup);status.textContent='已要求瀏覽器下載備份；請到檔案 App／下載確認檔案。'}catch{status.textContent='備份下載未完成；請勿清除舊資料。';}});backups.append(b);}
 if(standalone)addNote('舊 iPhone 主畫面圖示可能使用獨立儲存空間。請保留下載檔，從新版圖示使用相應匯入功能並核對資料；不保證儲存自動共用。');
 else addNote('一般同一瀏覽器、同一網域的分頁可共用本機資料。新版已顯示相同資料時，不必再次匯入。');
 link.href=current.href;link.removeAttribute('aria-disabled');
 if(restoreURL){const u=new URL(restoreURL);if(u.origin!==current.origin||!u.pathname.startsWith(current.pathname)||u.search||u.hash||u.username||u.password)throw Error('未核准還原入口');const a=document.createElement('a');a.href=u.href;a.textContent='新版：從舊版設定備份還原';a.className='secondary';backups.append(a);}
}
