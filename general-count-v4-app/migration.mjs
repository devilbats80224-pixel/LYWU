import {mountMigration} from '../legacy-migration/common.mjs';
import {collectConstructionMigration} from '../legacy-migration/construction.mjs';
mountMigration({title:'施工管制表整理工具',currentURL:'https://devilbats80224-pixel.github.io/construction-report-organizer/',collect:collectConstructionMigration,restoreURL:'https://devilbats80224-pixel.github.io/construction-report-organizer/migration/'}).catch(()=>{const s=document.getElementById('status');if(s)s.textContent='無法安全完成舊版資料檢查；未清除任何資料。';});
