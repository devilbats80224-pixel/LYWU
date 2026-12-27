import {mountMigration} from '../legacy-migration/common.mjs';
import {collectF20Migration} from '../legacy-migration/f20.mjs';
mountMigration({title:'緊急應變資訊整合系統',currentURL:'https://devilbats80224-pixel.github.io/f20-emergency-info-app/',collect:collectF20Migration}).catch(()=>{const s=document.getElementById('status');if(s)s.textContent='無法安全完成舊版資料檢查；未清除任何資料。';});
