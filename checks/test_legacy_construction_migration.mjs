import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {collectConstructionMigration,CONSTRUCTION_KEYS} from '../legacy-migration/construction.mjs';
const root=new URL('../general-count-v4-app/',import.meta.url),read=p=>readFileSync(new URL(p,root),'utf8');
test('exact old construction settings backup only reads original allowlist and does not export unrelated data',async()=>{
 const state=new Map(CONSTRUCTION_KEYS.map((k,i)=>[k,'synthetic-'+i]));const r=await collectConstructionMigration({readLocal:k=>{assert.ok(state.has(k));return state.get(k);}},()=> '2026-12-27T00:00:00.000Z');
 assert.equal(r.blocked,false);assert.deepEqual(new Map(r.backups[0].payload.entries.map(e=>[e.key,e.value])),state);
});
test('actual old construction shell only links current restore; no duplicate app or old SOP assets',()=>{
 const a=read('index.html'),b=read('index.single.html');assert.equal(a,b);assert.ok(a.length<2000);assert.match(a,/id="current-link" aria-disabled="true"/u);assert.match(a,/connect-src 'none'/u);assert.doesNotMatch(a,/http-equiv="refresh"|localStorage\.setItem/u);
 const mod=read('migration.mjs');assert.match(mod,/collect:collectConstructionMigration/u);assert.match(mod,/restoreURL:'https:\/\/devilbats80224-pixel\.github\.io\/construction-report-organizer\/migration\/'/u);
 assert.deepEqual(readdirSync(new URL('sop/',root)).sort(),['index.html']);assert.match(read('sop/index.html'),/https:\/\/devilbats80224-pixel\.github\.io\/construction-report-organizer\/sop\//u);
});
