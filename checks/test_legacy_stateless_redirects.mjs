import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
const root=new URL('../',import.meta.url);
function exactRedirect(path,target){
 const text=readFileSync(new URL(path,root),'utf8');
 assert.deepEqual([...text.matchAll(/content="0;url=([^"]+)"/gu)].map(x=>x[1]),[target]);
 assert.deepEqual([...text.matchAll(/href="([^"]+)"/gu)].map(x=>x[1]),[target]);
 assert.doesNotMatch(text,/<script|localStorage|indexedDB|fetch\(/iu);
 assert.ok(Buffer.byteLength(text)<1500,'compatibility route must not retain the old app');
}
test('photo and radiation SOP have only fixed independent links',()=>{
 exactRedirect('照片去背合成助手.html','https://devilbats80224-pixel.github.io/photo-cutout-composer/');
 exactRedirect('radiation-armband-v20-app/sop/index.html','https://devilbats80224-pixel.github.io/radiation-armband-app/sop/');
 assert.deepEqual(readdirSync(new URL('radiation-armband-v20-app/sop/',root)).sort(),['index.html']);
});
test('both radiation compatibility URLs preserve only read-only migration shell with initially disabled link',()=>{
 const a=readFileSync(new URL('radiation-armband-v20-app/index.html',root),'utf8'),b=readFileSync(new URL('radiation-armband-v20-app/index.single.html',root),'utf8');
 assert.equal(a,b);assert.ok(Buffer.byteLength(a)<2000);assert.match(a,/id="current-link" aria-disabled="true"/u);
 assert.doesNotMatch(a,/http-equiv="refresh"/iu);assert.match(a,/src="\.\/migration\.mjs"/u);assert.match(a,/connect-src 'none'/u);const m=readFileSync(new URL('radiation-armband-v20-app/migration.mjs',root),'utf8');assert.match(m,/collect:collectRadiationMigration/u);assert.match(m,/currentURL:'https:\/\/devilbats80224-pixel\.github\.io\/radiation-armband-app\/'/u);
});
