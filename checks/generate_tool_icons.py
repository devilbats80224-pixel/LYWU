#!/usr/bin/env python3
"""Canonical FabHub tool icons. Run with Pillow: python checks/generate_tool_icons.py [root]."""
import hashlib, json, math, sys
from pathlib import Path
from PIL import Image, ImageDraw
N=768
WHITE="#f8fcff"
MINT="#b9f4f1"
GOLD="#ffe3a0"
def rgb(h): return tuple(int(h[i:i+2],16) for i in (1,3,5))
def rgba(h,a=255): return (*rgb(h),a)
class Icon:
    def __init__(self,start,end):
        self.start=start;self.end=end
        a,b=rgb(start),rgb(end)
        # The entire square is opaque (including maskable icon corners).
        im=Image.new("RGB",(N,N))
        im.putdata([tuple(round(x+(y-x)*(0.55*j/(N-1)+0.45*i/(N-1))) for x,y in zip(a,b)) for j in range(N) for i in range(N)])
        self.im=im.convert("RGBA")
        self.draw=ImageDraw.Draw(self.im,"RGBA")
        self.parts=[f'<defs><linearGradient id="bg" x1="0" y1="0" x2="100%" y2="100%"><stop stop-color="{start}"/><stop offset="1" stop-color="{end}"/></linearGradient></defs>','<rect width="100" height="100" fill="url(#bg)"/>']
        self.circle(50,48,34,"#ffffff",None,1,28)
    def pt(self,p):return tuple(round(v*N/100) for v in p)
    def line(self,p,color=WHITE,w=4):
        q=[self.pt(t) for t in p]; n=max(1,round(w*N/100))
        self.draw.line(q,fill=rgba(color),width=n,joint="curve")
        for x,y in (q[0],q[-1]):self.draw.ellipse((x-n/2,y-n/2,x+n/2,y+n/2),fill=rgba(color))
        self.parts.append(f'<polyline points="{" ".join(f"{x},{y}" for x,y in p)}" fill="none" stroke="{color}" stroke-width="{w}" stroke-linecap="round" stroke-linejoin="round"/>')
    def rect(self,x,y,w,h,r,fill=None,stroke=None,sw=4):
        box=(*self.pt((x,y)),*self.pt((x+w,y+h)))
        self.draw.rounded_rectangle(box,radius=round(r*N/100),fill=rgba(fill) if fill else None,outline=rgba(stroke) if stroke else None,width=round(sw*N/100))
        self.parts.append(f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{r}" fill="{fill or "none"}" stroke="{stroke or "none"}" stroke-width="{sw}"/>')
    def circle(self,x,y,r,fill=None,stroke=None,sw=4,alpha=255):
        box=(*self.pt((x-r,y-r)),*self.pt((x+r,y+r)))
        if alpha<255:
            layer=Image.new("RGBA",(N,N));d=ImageDraw.Draw(layer);d.ellipse(box,fill=rgba(fill,alpha));self.im=Image.alpha_composite(self.im,layer);self.draw=ImageDraw.Draw(self.im,"RGBA")
        else:self.draw.ellipse(box,fill=rgba(fill) if fill else None,outline=rgba(stroke) if stroke else None,width=round(sw*N/100))
        self.parts.append(f'<circle cx="{x}" cy="{y}" r="{r}" fill="{fill or "none"}" stroke="{stroke or "none"}" stroke-width="{sw}" opacity="{alpha/255:.5f}"/>')
    def poly(self,p,fill,stroke=None,w=3):
        self.draw.polygon([self.pt(t) for t in p],fill=rgba(fill) if fill else None)
        if stroke:self.line(p+[p[0]],stroke,w)
        self.parts.append(f'<polygon points="{" ".join(f"{x},{y}" for x,y in p)}" fill="{fill or "none"}"/>')
        # SVG outline above was inserted first; move fill before outline.
        if stroke:self.parts[-2],self.parts[-1]=self.parts[-1],self.parts[-2]
    def curve(self,points,color=WHITE,w=4):
        # Cubic Bezier, sampled consistently in raster and vector source.
        a,b,c,d=points
        q=[tuple(round((1-t)**3*a[i]+3*(1-t)**2*t*b[i]+3*(1-t)*t*t*c[i]+t**3*d[i],3) for i in (0,1)) for t in [j/24 for j in range(25)]]
        self.line(q,color,w)
    def check(self,x,y,k=1,color=MINT):self.line([(x,y),(x+5*k,y+5*k),(x+14*k,y-5*k)],color,3.7)
    def svg(self):return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">'+'\n'.join(self.parts)+'</svg>\n'
    def save(self,path):
        self.im.convert("RGB").save(path,optimize=True)
def book(i):
    i.poly([(25,30),(38,27),(50,32),(62,27),(75,30),(75,67),(61,64),(50,69),(38,64),(25,67)],None,WHITE,4)
    i.line([(50,33),(50,69)],WHITE,3.5)
    i.line([(31,40),(42,39)],MINT,3);i.line([(31,49),(42,48)],MINT,3)
    i.circle(65,48,8,None,MINT,3.5);i.line([(70,54),(77,61)],MINT,3.5)
def translate(i):
    i.rect(26,29,35,29,6,WHITE);i.poly([(31,55),(31,64),(40,56)],WHITE)
    i.rect(42,43,32,29,6,None,MINT,4);i.poly([(64,69),(70,77),(70,68)],MINT)
    i.line([(33,48),(40,36),(47,48)],"#2857a8",3.2);i.line([(36,44),(44,44)],"#2857a8",3)
    i.line([(52,52),(65,52)],WHITE,3);i.line([(58,48),(58,63)],WHITE,3)
    i.line([(53,58),(64,62)],WHITE,2.8);i.line([(63,56),(53,64)],WHITE,2.8)
def logbook(i):
    i.rect(29,28,38,48,5,None,WHITE,4);i.rect(39,25,18,9,3,MINT)
    for y in (40,50,60):i.line([(37,y),(51,y)],WHITE,3)
    i.circle(66,65,10,"#334293",MINT,3.2)
    for a in range(0,360,45):
        t=math.radians(a);i.line([(66+9*math.cos(t),65+9*math.sin(t)),(66+13*math.cos(t),65+13*math.sin(t))],MINT,3)
    i.circle(66,65,3,MINT)
def orders(i):
    i.poly([(25,39),(47,29),(69,39),(47,49)],WHITE)
    i.poly([(25,39),(47,49),(47,72),(25,61)],None,WHITE,3.5)
    i.poly([(47,49),(69,39),(69,62),(47,72)],None,WHITE,3.5)
    i.line([(36,34),(58,44)],"#7b409d",3)
    i.circle(69,65,11,"#6f3997",MINT,3.5);i.check(62,65,.75)
def photo(i):
    i.rect(25,28,44,38,6,None,WHITE,3.5)
    i.circle(37,39,4,GOLD);i.poly([(29,59),(40,48),(48,55),(57,45),(64,54),(64,62),(29,62)],MINT)
    i.rect(44,43,31,31,5,"#8152b1",WHITE,3.5)
    for x in (49,59,69):i.line([(x,48),(x+3,48)],MINT,2.5)
    i.poly([(50,68),(57,58),(63,64),(70,55),(70,69)],WHITE)
def beacon(i):
    i.rect(30,58,40,12,4,WHITE)
    i.curve([(35,57),(35,33),(65,33),(65,57)],WHITE,4.5)
    i.line([(50,29),(50,23)],GOLD,3.5)
    i.line([(33,34),(28,28)],GOLD,3.5);i.line([(67,34),(72,28)],GOLD,3.5)
    i.line([(27,47),(23,47)],GOLD,3.5);i.line([(73,47),(77,47)],GOLD,3.5)
    i.line([(46,51),(51,45),(55,49)],GOLD,3.5)
def construction(i):
    i.rect(28,27,43,48,5,None,WHITE,4)
    i.rect(35,35,29,8,2,MINT)
    for y in (49,57,65):i.line([(35,y),(64,y)],WHITE,2.6)
    i.line([(44,48),(44,67)],WHITE,2.6);i.line([(54,48),(54,67)],WHITE,2.6)
    i.circle(69,67,10,"#265d8c",MINT,3.5);i.check(63,67,.75)
def radiation(i):
    i.rect(36,25,28,9,4,None,WHITE,3)
    i.rect(28,32,44,43,7,WHITE)
    i.circle(50,53,14,"#b86b0c")
    i.circle(50,53,3,WHITE)
    for angle in (-90,30,150):
        p=[(50+5*math.cos(math.radians(angle-25)),53+5*math.sin(math.radians(angle-25)))]
        p += [(50+12*math.cos(math.radians(angle+a)),53+12*math.sin(math.radians(angle+a))) for a in (-25,0,25)]
        p += [(50+5*math.cos(math.radians(angle+25)),53+5*math.sin(math.radians(angle+25)))]
        i.poly(p,WHITE)
    i.line([(37,69),(63,69)],"#b86b0c",2.7)
def chemical(i):
    i.rect(26,28,36,47,5,None,WHITE,4)
    i.line([(34,38),(54,38)],WHITE,3);i.line([(34,48),(47,48)],WHITE,3);i.check(34,59,.8)
    i.curve([(65,35),(61,44),(55,48),(55,54)],MINT,3.5);i.curve([(55,54),(55,67),(75,67),(75,54)],MINT,3.5);i.curve([(75,54),(75,48),(69,44),(65,35)],MINT,3.5)
    i.rect(63,63,15,12,3,"#27677d",WHITE,2.7);i.curve([(66,63),(66,55),(75,55),(75,63)],WHITE,2.7)
def additive(i):
    i.curve([(43,27),(39,37),(29,44),(29,55)],WHITE,4)
    i.curve([(29,55),(29,74),(57,74),(57,55)],WHITE,4)
    i.curve([(57,55),(57,44),(47,37),(43,27)],WHITE,4)
    i.curve([(35,57),(35,64),(41,67),(46,65)],MINT,3)
    i.rect(63,31,12,44,4,None,WHITE,3.2)
    for y in (39,50,61):i.line([(65,y),(70,y)],MINT,2.6)
    i.rect(66,63,6,9,2,MINT)
TOOLS=[
 ("sop-browser","SOP 管理","#387bd6","#2549a2",book),
 ("offline-manual-translator","翻譯翻譯","#326fcb","#2156a5",translate),
 ("machine-logbook","機台日誌","#6a78d4","#39408b",logbook),
 ("parts-order-log","料件訂單","#b36ac4","#71379d",orders),
 ("photo-cutout-composer","照片去背合成助手","#b76bcc","#7747a5",photo),
 ("f20-emergency-info-app","緊急應變資訊整合系統","#e85d67","#b02c4a",beacon),
 ("construction-report-organizer","施工報表整理","#4a9cc8","#285d90",construction),
 ("radiation-armband-app","輻射臂章檢點","#e6a844","#b76d0c",radiation),
 ("gas-chemical-workflow","送氣／送化作業申請與隔離管理系統","#4e99b1","#286476",chemical),
 ("additive-record-tool","添加劑紀錄管理","#5bb88a","#278166",additive),
]
LINKS={'sop-browser': ('https://devilbats80224-pixel.github.io/sop-browser/', 'https://devilbats80224-pixel.github.io/sop-browser/sop/index.html'), 'offline-manual-translator': ('https://devilbats80224-pixel.github.io/offline-manual-translator/', 'https://devilbats80224-pixel.github.io/offline-manual-translator/sop/'), 'machine-logbook': ('https://machine-logbook-beta.vercel.app/', 'https://machine-logbook-beta.vercel.app/sop/'), 'parts-order-log': ('https://parts-order-log.vercel.app/', 'https://parts-order-log.vercel.app/sop/index.html'), 'gas-detector-app': ('https://devilbats80224-pixel.github.io/gas-detector-app/index.single.html', 'https://devilbats80224-pixel.github.io/gas-detector-app/sop/'), 'gas-leak-response-app': ('https://devilbats80224-pixel.github.io/gas-leak-response-app/index.html', 'https://devilbats80224-pixel.github.io/gas-leak-response-app/sop/'), 'photo-cutout-composer': ('https://devilbats80224-pixel.github.io/photo-cutout-composer/', 'https://devilbats80224-pixel.github.io/photo-cutout-composer/sop/'), 'f20-emergency-info-app': ('https://devilbats80224-pixel.github.io/f20-emergency-info-app/', 'https://devilbats80224-pixel.github.io/f20-emergency-info-app/sop/'), 'construction-report-organizer': ('https://devilbats80224-pixel.github.io/construction-report-organizer/', 'https://devilbats80224-pixel.github.io/construction-report-organizer/sop/'), 'radiation-armband-app': ('https://devilbats80224-pixel.github.io/radiation-armband-app/', 'https://devilbats80224-pixel.github.io/radiation-armband-app/sop/'), 'gas-chemical-workflow': ('https://devilbats80224-pixel.github.io/gas-chemical-workflow/', 'https://devilbats80224-pixel.github.io/gas-chemical-workflow/sop/'), 'additive-record-tool': ('https://devilbats80224-pixel.github.io/additive-record-tool/', 'https://devilbats80224-pixel.github.io/additive-record-tool/sop/')}

LINKS=dict(list(LINKS.items())[:1]+[("sop-maker",("https://devilbats80224-pixel.github.io/sop-maker/","https://devilbats80224-pixel.github.io/sop-maker/sop/"))]+list(LINKS.items())[1:])

def main(root):
    dest=root/"assets"/"tools";dest.mkdir(parents=True,exist_ok=True)
    out={}
    for key,name,c1,c2,draw in TOOLS:
        icon=Icon(c1,c2);draw(icon);folder=dest/key;folder.mkdir(exist_ok=True)
        svg=folder/"icon.svg";svg.write_text(icon.svg(),encoding="utf-8")
        files={}
        for size in (180,192,512):
            p=folder/f"icon-{size}.png";icon.im.convert("RGB").resize((size,size),Image.Resampling.LANCZOS).save(p,optimize=True)
            files[str(size)]={"path":str(p.relative_to(root)),"sha256":hashlib.sha256(p.read_bytes()).hexdigest(),"purpose":"any maskable" if size==512 else "any"}
        out[key]={"name":name,"vector":str(svg.relative_to(root)),"icons":files,"app":LINKS[key][0],"sop":LINKS[key][1],"mode":"original-vector"}
    existing={'gas-detector-app': {'name': '氣體偵測器查詢', 'icons': {'1024': {'path': 'assets/tools/gas-detector-app/icon-1024.png', 'sha256': '21280cd78daabae0ac98761888b06eeaf0ad30c5b9788ae075804e0ce6ab2ba0', 'purpose': 'any', 'sourceSha256': 'dd4eb8109a3d0e6d26dd740d30897f3541c50f1a240915ad5efadeb76d3b2291', 'pixelSha256RGBA': '4c7f8569dbefe1c8c1491eaa482d377900f4f1b6917a2da0396d7531b2505b95'}}, 'app': 'https://devilbats80224-pixel.github.io/gas-detector-app/index.single.html', 'sop': 'https://devilbats80224-pixel.github.io/gas-detector-app/sop/', 'mode': 'existing-public-1024', 'source': {'repo': 'gas-detector-app', 'commit': '8c54a8aa750470ec8ffcc5aa65056377cf8d16b3', 'path': 'site/detector-icon-v2.png'}}, 'gas-leak-response-app': {'name': '氣體洩漏應變', 'icons': {'1024': {'path': 'assets/tools/gas-leak-response-app/icon-1024.png', 'sha256': '1f5358588e216c2baa8b271bd832b26fb7cabff155401d174808fd05e809e25f', 'purpose': 'any', 'sourceSha256': '56eab51a531494236d33f4e1860dce3932500a937593c0ad2f8846ddf8d24c33', 'pixelSha256RGBA': 'e06722fd8b0ec722c6f95ea9ada3a7e8c634b36c84e9f3825c33555d1d5d838e'}}, 'app': 'https://devilbats80224-pixel.github.io/gas-leak-response-app/index.html', 'sop': 'https://devilbats80224-pixel.github.io/gas-leak-response-app/sop/', 'mode': 'existing-public-1024', 'source': {'repo': 'gas-leak-response-app', 'commit': '538d47e3a19bab0f96d2e2eed53259ee33808993', 'path': 'site/leak-response-icon-v2.png'}}}
    for key,entry in existing.items():
        icon=entry["icons"]["1024"];raw=(root/icon["path"]).read_bytes()
        if hashlib.sha256(raw).hexdigest()!=icon["sha256"]:raise ValueError("Existing lossless icon bytes changed: "+key)
        if hashlib.sha256(Image.open(root/icon["path"]).convert("RGBA").tobytes()).hexdigest()!=icon["pixelSha256RGBA"]:raise ValueError("Original icon pixels changed: "+key)
        out[key]=entry
    # The maker provides its own original icon; preserve the exact released bytes.
    maker={'name': 'SOP 製作器', 'vector': 'assets/tools/sop-maker/icon.svg', 'icons': {'180': {'path': 'assets/tools/sop-maker/icon-180.png', 'sha256': 'a74911a31d9c7413a29192a0de4549c95dcf18dcfac62102c4ab7facc1fd1abe', 'purpose': 'any'}, '192': {'path': 'assets/tools/sop-maker/icon-192.png', 'sha256': '229ad515d55e42e579c176b226fe8721a404598ac125fc8f941c07b10521fd43', 'purpose': 'any'}, '512': {'path': 'assets/tools/sop-maker/icon-512.png', 'sha256': '2d3396c64f043a469f283b37e8d8f8965a0a0c2c09613e2e7143276a16116933', 'purpose': 'any maskable'}}, 'app': 'https://devilbats80224-pixel.github.io/sop-maker/', 'sop': 'https://devilbats80224-pixel.github.io/sop-maker/sop/', 'mode': 'original-vector'}
    for asset in maker["icons"].values():
        if hashlib.sha256((root/asset["path"]).read_bytes()).hexdigest()!=asset["sha256"]:raise ValueError("SOP maker original icon changed")
    if hashlib.sha256((root/maker["vector"]).read_bytes()).hexdigest()!="06b8b116d0b09d4b61b7ca9879fee1180c445d075b58d9518bef5547b7552058":raise ValueError("SOP maker original vector changed")
    out["sop-maker"]=maker
    (root/"assets"/"tool-icons.json").write_text(json.dumps({"schema":"fabhub-tool-icon-map-v2","tools":{k:out[k] for k in LINKS}},ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
if __name__=="__main__":main(Path(sys.argv[1]) if len(sys.argv)>1 else Path(__file__).resolve().parent.parent)
