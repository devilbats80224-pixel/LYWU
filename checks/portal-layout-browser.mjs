import assert from 'node:assert/strict'
import { readFile, mkdir } from 'node:fs/promises'
import { join } from 'node:path'
import { webkit,chromium,devices } from 'playwright'

const html = await readFile(new URL('../index.html', import.meta.url), 'utf8')
const manifestText=await readFile(new URL('../manifest.webmanifest',import.meta.url),'utf8')
const manifest=JSON.parse(manifestText)
assert.deepEqual([manifest.name,manifest.short_name,manifest.id,manifest.start_url,manifest.scope],['FabHub','FabHub','./','./','./'])
const icons=new Map()
for(const size of [180,192,512]){
 const path='assets/fabhub-'+size+'.png',bytes=await readFile(new URL('../'+path,import.meta.url))
 assert.deepEqual([bytes.readUInt32BE(16),bytes.readUInt32BE(20)],[size,size])
 icons.set(path,bytes)
}
assert.deepEqual(manifest.icons.map(x=>[x.src,x.sizes,x.purpose]),[['assets/fabhub-192.png','192x192','any'],['assets/fabhub-512.png','512x512','any maskable']])
const local='https://portal.test/LYWU/'
const output = process.env.PORTAL_SCREENSHOTS
if (output) await mkdir(output, {recursive:true})
for(const [engine,launcher,device] of [['ios',webkit,'iPhone 13'],['android',chromium,'Pixel 7']]) {
const browser = await launcher.launch({headless:true})
try {
  for (const width of [280,320,375,390,430,1280]) {
    const page = await browser.newPage({...(width<700?devices[device]:{}),viewport:{width,height:900},deviceScaleFactor:1})
    await page.route('**/*', r=>{
      const url=r.request().url()
      if(url===local)return r.fulfill({contentType:'text/html',body:html})
      if(url===local+'manifest.webmanifest')return r.fulfill({contentType:'application/manifest+json',body:manifestText})
      const icon=icons.get(url.slice(local.length))
      if(url.startsWith(local)&&icon)return r.fulfill({contentType:'image/png',body:icon})
      return r.abort()
    })
    await page.goto(local)
    assert.equal(await page.title(),'FabHub')
    assert.equal(await page.locator('h1').innerText(),'FabHub')
    assert.equal(await page.locator('meta[property="og:title"]').getAttribute('content'),'FabHub')
    assert.equal(await page.locator('meta[name="apple-mobile-web-app-title"]').getAttribute('content'),'FabHub')
    assert.equal(await page.locator('link[rel="apple-touch-icon"]').getAttribute('href'),'assets/fabhub-180.png')
    assert.equal(await page.locator('link[rel="manifest"]').getAttribute('href'),'manifest.webmanifest')
    assert.equal(await page.evaluate(async()=>{const m=await fetch(document.querySelector('link[rel=manifest]').href).then(r=>r.json());return m.name}),'FabHub')
    const expectedMobile='手機安裝：iOS Safari「分享」→「加入主畫面」；Android Chrome「⋮」→「加到主畫面」或「安裝應用程式」。'
    const cardCopy=await page.evaluate(()=>[...document.querySelectorAll('.card')].filter(c=>c.querySelector('.card-actions')).map(c=>{
      const a=c.querySelector('.card-actions'),p=c.querySelector('.mobile-install'),b=a.querySelector('.btn:not(.secondary)'),r=c.getBoundingClientRect(),q=p?.getBoundingClientRect(),t=a.getBoundingClientRect()
      return {title:b?.textContent,install:p?.textContent,one:c.querySelectorAll('.mobile-install').length,below:!!q&&q.top>=t.bottom&&q.height>0,inside:!!q&&q.left>=r.left&&q.right<=r.right&&q.bottom<=r.bottom}
    }))
    assert.equal(cardCopy.length,12)
    const logbook = page.locator('.card').filter({has:page.getByRole('heading',{name:'機台日誌',exact:true})})
    assert.equal(await logbook.getByRole('link',{name:'開啟APP頁面',exact:true}).getAttribute('href'),'https://machine-logbook-beta.vercel.app/')
    const logbookGuide=logbook.getByRole('link',{name:'閱讀 SOP（圖文）',exact:true})
    assert.equal(await logbookGuide.count(),1)
    assert.equal(await logbookGuide.getAttribute('href'),'https://machine-logbook-beta.vercel.app/sop/')
    assert.equal(await logbookGuide.isVisible(),true)
    const translator=page.locator('.card').filter({has:page.getByRole('heading',{name:'翻譯翻譯',exact:true})})
    assert.equal(await translator.getByRole('link',{name:'開啟APP頁面',exact:true}).getAttribute('href'),'https://devilbats80224-pixel.github.io/offline-manual-translator/')
    const translatorGuide=translator.getByRole('link',{name:'閱讀 SOP（圖文）',exact:true})
    assert.equal(await translatorGuide.count(),1)
    assert.equal(await translatorGuide.getAttribute('href'),'https://devilbats80224-pixel.github.io/offline-manual-translator/sop/')
    assert.equal(await translatorGuide.isVisible(),true)
    assert.equal(await page.getByRole('link',{name:'閱讀 SOP（圖文）',exact:true}).count(),12)

    for(const c of cardCopy)assert.deepEqual(c,{title:'開啟APP頁面',install:expectedMobile,one:1,below:true,inside:true})
    if (width===390&&engine==='ios') {
      const prior = await page.evaluate(() => {
        const wrappers=[...document.querySelectorAll('.card-actions')]
        for (const wrapper of wrappers) wrapper.replaceWith(...wrapper.childNodes)
        const style=document.createElement('style')
        style.textContent='.work-grid .card{margin:0;display:flex;flex-direction:column;align-items:flex-start}.work-grid h3{margin:0;font-size:17px}.btn + .btn{margin-left:8px}'
        document.head.append(style)
        const cards=[...document.querySelectorAll('.work-grid .card')]
        const buttons=cards[0].querySelectorAll('.btn')
        const a=buttons[0].getBoundingClientRect(),b=buttons[1].getBoundingClientRect()
        return {stacked:b.y>a.y,offset:b.x-a.x,title:getComputedStyle(cards[0].querySelector('h3')).fontSize,lower:getComputedStyle(document.querySelector('.wrap > .card h2')).fontSize}
      })
      assert.deepEqual(prior,{stacked:true,offset:8,title:'17px',lower:'24px'},'RED: former card styles stack and offset guide button')
      if(output) await page.screenshot({path:join(output,'before-390.png'),fullPage:true})
      await page.setContent(html)
    }
    const actual = await page.evaluate(() => {
      const rect=e=>{const r=e.getBoundingClientRect();return {x:r.x,y:r.y,right:r.right,bottom:r.bottom,width:r.width,height:r.height}}
      const style=(e,props)=>Object.fromEntries(props.map(p=>[p,getComputedStyle(e)[p]]))
      return {viewport:document.documentElement.clientWidth,scroll:document.documentElement.scrollWidth,cards:[...document.querySelectorAll('.card')].filter(e=>e.querySelector('.card-actions')).map(card=>{
        const title=card.querySelector('h2,h3'),desc=card.querySelector('.tool-description'),actions=card.querySelector('.card-actions')
        return {card:rect(card),padding:style(card,['padding','borderRadius']),title:style(title,['fontSize','fontWeight','lineHeight','margin']),description:style(desc,['fontSize','lineHeight','margin']),actions:rect(actions),gap:style(actions,['columnGap','rowGap','justifyContent','flexWrap']),buttons:[...actions.querySelectorAll('a')].map(a=>({rect:rect(a),style:style(a,['margin','fontSize','fontWeight','lineHeight','padding'])}))}
      })}
    })
    assert.equal(actual.cards.length,12)
    assert.equal(actual.scroll,actual.viewport,'no horizontal overflow')
    const first=actual.cards[0]
    for(const c of actual.cards){
      assert.equal(c.card.x,first.card.x,'all cards align')
      assert.equal(c.card.width,first.card.width,'all cards use the same width')
      for(const prop of ['padding','title','description','gap']) assert.deepEqual(c[prop],first[prop],prop+' uses shared style')
      for(const b of c.buttons){
        assert.deepEqual(b.style,first.buttons[0].style,'shared button dimensions / no asymmetric margins')
        assert(b.rect.x>=c.actions.x && b.rect.right<=c.actions.right+.1,'button fits card')
      }
      assert.equal(c.buttons[0].rect.x,c.actions.x,'first action aligned to left')
      if(c.buttons.length===2){
        const [a,b]=c.buttons.map(v=>v.rect)
        if(b.y===a.y) assert.equal(b.x-a.right,8,'horizontal action gap')
        else {assert.equal(b.x,a.x,'wrapped action aligned left');assert.equal(b.y-a.bottom,8,'vertical action gap')}
        if(width>=375) assert.equal(b.y,a.y,'paired actions must be side-by-side at normal phone/desktop widths')
      }
    }
    assert.equal(first.title.fontSize,'24px')
    if(output) await page.screenshot({path:join(output,'after-'+engine+'-'+width+'.png'),fullPage:true})
    console.log('PASS: actual '+engine+' layout width='+width+' 12 tool cards')
    await page.close()
  }
} finally { await browser.close() }
}
