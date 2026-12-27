import {mountMigration} from '../legacy-migration/common.mjs';
import {collectAdditiveMigration} from '../legacy-migration/additive.mjs';
mountMigration({title:'添加劑記錄管理',currentURL:'https://devilbats80224-pixel.github.io/additive-record-tool/',collect:collectAdditiveMigration}).catch(()=>{const s=document.getElementById('status');if(s)s.textContent='無法安全完成舊版資料檢查；未清除任何資料。';});
