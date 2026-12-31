import assert from 'node:assert/strict'
import { readFile, mkdir } from 'node:fs/promises'
import { join } from 'node:path'
import { webkit,chromium,devices } from 'playwright'
const root=new URL('../',import.meta.url)
const html=await readFile(new URL('index.html',root),'utf8')
const manifestText=await readFile(new URL('manifest.webmanifest',root),'utf8'),manifest=JSON.parse(manifestText)
const iconMap=JSON.parse(await readFile(new URL('assets/tool-icons.json',root),'utf8')).tools
assert.deepEqual([manifest.name,manifest.short_name,manifest.id,manifest.start_url,manifest.scope],['FabHub','FabHub','./','./','./'])
assert.deepEqual(manifest.icons.map(x=>[x.src,x.sizes,x.purpose]),[['assets/fabhub-192.png','192x192','any'],['assets/fabhub-512.png','512x512','any maskable']])
const icons=new Map()
for(const size of [180,192,512]){
 const path='assets/fabhub-'+size+'.png',bytes=await readFile(new URL(path,root))
 assert.deepEqual([bytes.readUInt32BE(16),bytes.readUInt32BE(20)],[size,size]);icons.set(path,bytes)
}
for(const entry of Object.values(iconMap)){
 const size=entry.mode==='existing-public-1024'?1024:192,p=entry.icons[String(size)].path,b=await readFile(new URL(p,root))
 assert.deepEqual([b.readUInt32BE(16),b.readUInt32BE(20)],[size,size]);icons.set(p,b)
}
const local='https://portal.test/LYWU/',output=process.env.PORTAL_SCREENSHOTS
if(output)await mkdir(output,{recursive:true})
const install='手機安裝：iOS Safari「分享」→「加入主畫面」；Android Chrome「⋮」→「加到主畫面」或「安裝應用程式」。'
for(const [engine,launcher,device] of [['ios',webkit,'iPhone 13'],['android',chromium,'Pixel 7']]){
 const browser=await launcher.launch({headless:true})
 try{
  for(const width of [280,320,375,390,430,768,1280]){
   const page=await browser.newPage({...(width<700?devices[device]:{}),viewport:{width,height:900},deviceScaleFactor:1})
   await page.route('**/*',r=>{
    const url=r.request().url()
    if(url===local)return r.fulfill({contentType:'text/html',body:html})
    if(url===local+'manifest.webmanifest')return r.fulfill({contentType:'application/manifest+json',body:manifestText})
    const icon=icons.get(url.slice(local.length))
    if(url.startsWith(local)&&icon)return r.fulfill({contentType:'image/png',body:icon})
    return r.abort()
   })
   await page.goto(local,{waitUntil:'load'})
   assert.equal(await page.title(),'FabHub');assert.equal(await page.locator('h1').innerText(),'FabHub')
   assert.equal(await page.locator('.tool-list').count(),1,'one unified visible list')
   assert.equal(await page.locator('.tool-list > .card').count(),13,'all thirteen tools in the same list')
   assert.equal(await page.locator('.section-title').allTextContents().then(x=>x.join('')),'工具網頁')

   assert.equal(await page.locator('meta[property="og:title"]').getAttribute('content'),'FabHub')
   assert.equal(await page.locator('meta[name="apple-mobile-web-app-title"]').getAttribute('content'),'FabHub')
   assert.equal(await page.locator('link[rel="apple-touch-icon"]').getAttribute('href'),'assets/fabhub-180.png')
   assert.equal(await page.evaluate(async()=>{const m=await fetch(document.querySelector('link[rel=manifest]').href).then(r=>r.json());return m.name}),'FabHub')
   assert.equal(await page.locator('.mobile-install').count(),1);assert.equal(await page.locator('.mobile-install').innerText(),install)
   assert.equal(await page.locator('.card').count(),13)
   const rows=await page.evaluate(()=>{
    const rect=e=>{const r=e.getBoundingClientRect();return {x:r.x,y:r.y,right:r.right,bottom:r.bottom,width:r.width,height:r.height}}
    return {viewport:document.documentElement.clientWidth,scroll:document.documentElement.scrollWidth,install:rect(document.querySelector('.mobile-install')),
     rows:[...document.querySelectorAll('.card')].map(row=>{
      const img=row.querySelector('.tool-icon'),copy=row.querySelector('.tool-copy'),title=copy.querySelector('h3'),desc=copy.querySelector('p'),links=[...row.querySelectorAll('.card-actions a')]
      return {id:row.dataset.tool,box:rect(row),icon:rect(img),iconLoaded:img.complete&&img.naturalWidth>0,naturalWidth:img.naturalWidth,naturalHeight:img.naturalHeight,iconPath:img.getAttribute('src'),radius:parseFloat(getComputedStyle(img).borderTopLeftRadius),copy:rect(copy),title:title.textContent,desc:desc.textContent,clip:title.scrollWidth>title.clientWidth||desc.scrollWidth>desc.clientWidth,
       links:links.map(a=>({box:rect(a),text:a.textContent,href:a.getAttribute('href'),label:a.getAttribute('aria-label'),color:getComputedStyle(a).color,background:getComputedStyle(a).backgroundColor}))}
     })}
   })
   if(width===390){
    for(const id of ['gas-detector-app','gas-leak-response-app']){
     const pixelSha=await page.locator('[data-tool="'+id+'"] img').evaluate(async img=>{
      const c=document.createElement('canvas');c.width=img.naturalWidth;c.height=img.naturalHeight;const ctx=c.getContext('2d');ctx.drawImage(img,0,0);
      const pixels=ctx.getImageData(0,0,c.width,c.height).data;
      const hash=await crypto.subtle.digest('SHA-256',pixels);
      return [...new Uint8Array(hash)].map(x=>x.toString(16).padStart(2,'0')).join('');
     });
     assert.equal(pixelSha,iconMap[id].icons['1024'].pixelSha256RGBA,'actual browser decoded original pixels must remain identical');
    }
   }
   assert.equal(rows.scroll,rows.viewport,'no document horizontal overflow')
   assert.equal(rows.rows.length,13);assert(rows.install.bottom<rows.rows[0].box.y,'single phone note before all tools')
   const first=rows.rows[0]
   const luminance=c=>{const parts=c.match(/\d+(?:\.\d+)?/g).slice(0,3).map(x=>Number(x)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);return .2126*parts[0]+.7152*parts[1]+.0722*parts[2]}
   const contrast=(a,b)=>{const x=luminance(a),y=luminance(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05)}
   for(const r of rows.rows){
    const e=iconMap[r.id];assert.ok(e);assert.equal(r.title,e.name);assert.ok(r.desc.length>10)
    const size=e.mode==='existing-public-1024'?1024:192;assert.equal(r.iconLoaded,true);assert.deepEqual([r.naturalWidth,r.naturalHeight],[size,size]);assert.equal(r.iconPath,e.icons[String(size)].path);assert(r.radius>=12)
    assert.equal(r.icon.width,r.icon.height);assert(r.icon.width>=56&&r.icon.width<=76)
    assert.equal(r.box.x,first.box.x);assert.equal(r.box.width,first.box.width)
    assert(r.copy.x>=r.icon.right+9);assert(!r.clip,'text cannot clip')
    assert.deepEqual(r.links.map(a=>[a.text,a.href]),[['打開',e.app],['閱讀 SOP',e.sop]])
    assert.equal(r.links[0].label,'打開 '+e.name);assert.equal(r.links[1].label,'閱讀 SOP：'+e.name)
    for(const a of r.links){assert(contrast(a.color,a.background)>=4.5,'accessible action text contrast');assert(a.box.width>=44&&a.box.height>=44,'accessible touch target');assert(a.box.x>=r.box.x-.1&&a.box.right<=r.box.right+.1&&a.box.bottom<=r.box.bottom+.1)}
    const [a,b]=r.links.map(x=>x.box)
    if(width<340){assert(a.x>=r.copy.x-.1&&a.y>=r.copy.bottom);assert(b.x>=a.right||b.y>=a.bottom)}
    else {assert(a.x>=r.copy.right+9);assert(b.x>=r.copy.right+9);if(width<=620)assert(b.y>=a.bottom+3);else assert(b.x>=a.right+7)}
   }
   if(output)await page.screenshot({path:join(output,'after-'+engine+'-'+width+'.png'),fullPage:true})
   console.log('PASS: actual '+engine+' width='+width+' 13 loaded distinct tool icons, exact URLs, compact accessible actions')
   await page.close()
  }
 }finally{await browser.close()}
}
