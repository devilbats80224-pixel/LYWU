import {mountMigration} from '../legacy-migration/common.mjs';
import {collectLeakMigration} from '../legacy-migration/gas.mjs';
mountMigration({title:"氣體洩漏應變",currentURL:"https://devilbats80224-pixel.github.io/gas-leak-response-app/index.html",collect:collectLeakMigration}).catch(()=>{const s=document.getElementById('status');if(s)s.textContent='無法安全完成舊版資料檢查；未清除任何資料。';});
