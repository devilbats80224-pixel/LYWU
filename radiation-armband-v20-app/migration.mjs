import {mountMigration} from '../legacy-migration/common.mjs';
import {collectRadiationMigration} from '../legacy-migration/radiation-armband.mjs';
mountMigration({title:'輻射臂章檢點',currentURL:'https://devilbats80224-pixel.github.io/radiation-armband-app/',collect:collectRadiationMigration}).catch(()=>{const s=document.getElementById('status');if(s)s.textContent='無法安全完成舊版資料檢查；未清除任何資料。';});
