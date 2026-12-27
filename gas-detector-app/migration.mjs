import {mountMigration} from '../legacy-migration/common.mjs';
import {collectDetectorMigration} from '../legacy-migration/gas.mjs';
mountMigration({title:"氣體偵測器查詢",currentURL:"https://devilbats80224-pixel.github.io/gas-detector-app/index.single.html",collect:collectDetectorMigration}).catch(()=>{const s=document.getElementById('status');if(s)s.textContent='無法安全完成舊版資料檢查；未清除任何資料。';});
