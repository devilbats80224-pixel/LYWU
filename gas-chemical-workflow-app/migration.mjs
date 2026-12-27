import {mountMigration} from '../legacy-migration/common.mjs';
import {collectGasMigration} from '../legacy-migration/gas-chemical.mjs';
mountMigration({title:'送氣／送化紀錄管理',currentURL:'https://devilbats80224-pixel.github.io/gas-chemical-workflow/',collect:collectGasMigration}).catch(()=>{const s=document.getElementById('status');if(s)s.textContent='無法安全完成舊版資料檢查；未清除任何資料。';});
