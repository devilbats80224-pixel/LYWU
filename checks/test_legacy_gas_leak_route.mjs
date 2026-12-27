import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {resolve} from 'node:path';
const root=new URL('../gas-leak-response-app/',import.meta.url),read=f=>readFileSync(new URL(f,root),'utf8');
test('legacy leak route only invokes read-only migration, keeps prior PWA identity and no duplicated catalogue',()=>{
 for(const f of ['index.html','index.single.html']){const v=read(f);assert.ok(v.length<3000);assert.match(v,/src="\.\/migration.mjs"/);assert.match(v,/aria-disabled="true"/);assert.doesNotMatch(v,/const PRESET|localStorage\.setItem|indexedDB\.deleteDatabase/);}
 assert.equal(read('index.html'),read('index.single.html'));
 assert.match(read('migration.mjs'),/collectLeakMigration/);assert.match(read('migration.mjs'),/https:\/\/devilbats80224-pixel.github.io\/gas-leak-response-app\/index.html/);
 const m=JSON.parse(read('manifest.webmanifest'));assert.equal(m.start_url,'./index.html');assert.equal(m.scope,'./');assert.equal(m.icons[0].src,'https://devilbats80224-pixel.github.io/gas-leak-response-app/leak-response-icon-v2.png');
 assert.match(read('sw.js'),/self.registration.unregister/);assert.doesNotMatch(read('sw.js'),/caches\.|localStorage\.|indexedDB\./);
});
