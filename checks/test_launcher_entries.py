import re
import hashlib
import json
import math
import struct
import xml.etree.ElementTree as ET
import unittest
from html.parser import HTMLParser
from pathlib import Path

WORK_TOOLS = [
    "https://devilbats80224-pixel.github.io/sop-browser/",
    "https://devilbats80224-pixel.github.io/offline-manual-translator/",
    "https://machine-logbook-beta.vercel.app/",
    "https://parts-order-log.vercel.app/",
]
WORK_GUIDES = {WORK_TOOLS[0]: "https://devilbats80224-pixel.github.io/sop-browser/sop/index.html", WORK_TOOLS[1]: "https://devilbats80224-pixel.github.io/offline-manual-translator/sop/", WORK_TOOLS[2]: "https://machine-logbook-beta.vercel.app/sop/", WORK_TOOLS[3]: "https://parts-order-log.vercel.app/sop/index.html"}
WORK_TOOLS.insert(1,"https://devilbats80224-pixel.github.io/sop-maker/")
WORK_GUIDES[WORK_TOOLS[1]]="https://devilbats80224-pixel.github.io/sop-maker/sop/"
OFFLINE_LINKS = [
    "https://devilbats80224-pixel.github.io/gas-detector-app/index.single.html",
    "https://devilbats80224-pixel.github.io/gas-detector-app/sop/",
    "https://devilbats80224-pixel.github.io/gas-leak-response-app/index.html",
    "https://devilbats80224-pixel.github.io/gas-leak-response-app/sop/",
    "https://devilbats80224-pixel.github.io/photo-cutout-composer/",
    "https://devilbats80224-pixel.github.io/photo-cutout-composer/sop/",
    "https://devilbats80224-pixel.github.io/f20-emergency-info-app/",
    "https://devilbats80224-pixel.github.io/f20-emergency-info-app/sop/",
    "https://devilbats80224-pixel.github.io/construction-report-organizer/",
    "https://devilbats80224-pixel.github.io/construction-report-organizer/sop/",
    "https://devilbats80224-pixel.github.io/radiation-armband-app/",
    "https://devilbats80224-pixel.github.io/radiation-armband-app/sop/",
    "https://devilbats80224-pixel.github.io/gas-chemical-workflow/",
    "https://devilbats80224-pixel.github.io/gas-chemical-workflow/sop/",
    "https://devilbats80224-pixel.github.io/additive-record-tool/",
    "https://devilbats80224-pixel.github.io/additive-record-tool/sop/",
]


OFFLINE_TOOLS = [
    ("氣體偵測器查詢", "依氣體查可用的偵測器與 CLPX 紙帶，也能用紙帶反查對應氣體。"),
    ("氣體洩漏應變", "查找各種氣體的危害資訊與洩漏應變資料，並管理相關照片與附件。"),
    ("照片去背合成助手", "可離線載入背景圖與前景圖，做取樣色去背、筆刷修邊、陰影與光色融合後匯出。"),
    ("緊急應變資訊整合系統", "把應變工具與參考資料集中成分頁，方便依需求切換查找。"),
    ("施工報表整理", "匯入施工資料，依規則分類、核對與修改，再匯出報表及件數統計。"),
    ("輻射臂章檢點", "記錄輻射臂章的發放與繳回，快速核對未繳回臂章並查詢歷史紀錄。"),
    ("送氣／送化作業申請與隔離管理系統", "新增送氣或送化申請、記錄隔離點位，並追蹤作業狀態與結束確認。"),
    ("添加劑紀錄管理", "記錄各機台的水位、巡檢結果與加酸批次，方便回查、匯出與備份。"),
]
ROOT = Path(__file__).resolve().parent.parent


class Launcher(HTMLParser):
    def __init__(self):
        super().__init__()
        self.active = False
        self.anchors = []
        self.external = []
        self.embeds = []
        self.labels = []
        self.offline_headings = []
        self.tool_descriptions = []
        self.capture = None
        self.captured = []

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag == "li" and "card" in attrs.get("class", "").split():
            self.active = attrs.get("data-tool") in {"sop-browser", "sop-maker", "offline-manual-translator", "machine-logbook", "parts-order-log"}
        if not self.active and (tag == "h3" or (tag == "h2" and attrs.get("id") == "offline-note-title") or (tag == "p" and "tool-description" in attrs.get("class", "").split())):
            self.capture = tag
            self.captured = []
        if tag == "a":
            collection = self.external if self.active else self.anchors
            collection.append(attrs.get("href"))
        if self.active and tag in {"iframe", "script", "object", "embed", "form"}:
            self.embeds.append(tag)

    def handle_endtag(self, tag):
        if self.capture == tag:
            value = "".join(self.captured).strip()
            if tag in ("h2", "h3"):
                self.offline_headings.append(value)
            elif tag == "p":
                self.tool_descriptions.append(value)
            self.capture = None
        if self.active and tag == "li":
            self.active = False

    def handle_data(self, data):
        if self.capture:
            self.captured.append(data)
        if self.active:
            self.labels.append(data)


class LauncherTest(unittest.TestCase):
    def setUp(self):
        self.page = Launcher()
        self.html = (ROOT / "index.html").read_text(encoding="utf-8")
        self.page.feed(self.html)

    def test_one_unified_tool_list(self):
        self.assertEqual(self.html.count('class="tool-list"'), 1)
        self.assertIn('>工具網頁</h2>', self.html)
        self.assertNotIn('>獨立工具</h2>', self.html)
        self.assertNotIn('>工作網頁</h2>', self.html)

    def test_every_tool_has_compact_icon_pair_and_one_global_install_instruction(self):
        expected = '手機安裝：iOS Safari「分享」→「加入主畫面」；Android Chrome「⋮」→「加到主畫面」或「安裝應用程式」。'
        rows = re.findall(r'<li class="card" data-tool="([^"]+)">(.*?)</li>', self.html, flags=re.S)
        self.assertEqual(len(rows), 13)
        self.assertEqual(self.html.count(expected), 1)
        self.assertEqual(self.html.count('class="mobile-install"'), 1)
        self.assertLess(self.html.index(expected), self.html.index('data-tool='))
        self.assertNotIn("開啟APP頁面", self.html)
        for key, row in rows:
            with self.subTest(tool=key):
                self.assertIn(f'src="assets/tools/{key}/icon-{"1024" if key in ("gas-detector-app","gas-leak-response-app") else "192"}.png"', row)
                self.assertEqual(re.findall(r'<a class="btn(?: secondary)?" href="[^"]+" aria-label="[^"]+">([^<]+)</a>', row), ['打開','閱讀 SOP'])
                self.assertNotIn('手機安裝：',row)

    def test_icon_map_is_exact_distinct_opaque_and_maskable_safe(self):
        data=json.loads((ROOT/"assets/tool-icons.json").read_text())["tools"]
        rows=re.findall(r'<li class="card" data-tool="([^"]+)">(.*?)</li>',self.html,re.S)
        self.assertEqual(list(data),[k for k,_ in rows])
        seen=set()
        for key,row in rows:
            entry=data[key]
            self.assertIn('<h3>'+entry["name"]+'</h3>',row)
            self.assertEqual(re.findall(r'<a [^>]*href="([^"]+)"',row),[entry["app"],entry["sop"]])
            existing=key in ("gas-detector-app","gas-leak-response-app")
            self.assertEqual(entry["mode"],"existing-public-1024" if existing else "original-vector")
            self.assertEqual(set(entry["icons"]),{"1024"} if existing else {"180","192","512"})
            for size,meta in entry["icons"].items():
                raw=(ROOT/meta["path"]).read_bytes()
                self.assertEqual(raw[:8],b"\x89PNG\r\n\x1a\n")
                self.assertEqual(struct.unpack(">II",raw[16:24]),(int(size),int(size)))
                self.assertEqual(raw[25],2,"opaque RGB icon, never transparent rounded corners")
                self.assertEqual(hashlib.sha256(raw).hexdigest(),meta["sha256"])
                self.assertNotIn(meta["sha256"],seen);seen.add(meta["sha256"])
                self.assertEqual(meta["purpose"],"any maskable" if size=="512" else "any")
            if existing:
                originals={
                    "gas-detector-app":("8c54a8aa750470ec8ffcc5aa65056377cf8d16b3","site/detector-icon-v2.png","dd4eb8109a3d0e6d26dd740d30897f3541c50f1a240915ad5efadeb76d3b2291"),
                    "gas-leak-response-app":("538d47e3a19bab0f96d2e2eed53259ee33808993","site/leak-response-icon-v2.png","56eab51a531494236d33f4e1860dce3932500a937593c0ad2f8846ddf8d24c33")}
                commit,path,digest=originals[key]
                self.assertEqual(entry["source"],{"repo":key,"commit":commit,"path":path})
                self.assertEqual(entry["icons"]["1024"]["sourceSha256"],digest)
                pixels={"gas-detector-app":"4c7f8569dbefe1c8c1491eaa482d377900f4f1b6917a2da0396d7531b2505b95","gas-leak-response-app":"e06722fd8b0ec722c6f95ea9ada3a7e8c634b36c84e9f3825c33555d1d5d838e"}
                self.assertEqual(entry["icons"]["1024"]["pixelSha256RGBA"],pixels[key])
                self.assertEqual([p.name for p in (ROOT/"assets/tools"/key).iterdir()],["icon-1024.png"])
                self.assertNotIn("vector",entry)
                continue
            svg=ET.parse(ROOT/entry["vector"]).getroot()
            self.assertEqual(svg.attrib["viewBox"],"0 0 100 100")
            # Every foreground stroke/shape fits Android maskable safe circle.
            for el in svg:
                tag=el.tag.rsplit("}",1)[-1];v=el.attrib
                sw=float(v.get("stroke-width",0))/2 if v.get("stroke","none")!="none" else 0
                radii=[]
                if tag=="circle":
                    radii=[math.hypot(float(v["cx"])-50,float(v["cy"])-50)+float(v["r"])+sw]
                elif tag=="rect" and v.get("fill")!="url(#bg)":
                    x,y,w,h=map(float,[v["x"],v["y"],v["width"],v["height"]])
                    radii=[math.hypot(a-50,b-50)+sw for a in (x,x+w) for b in (y,y+h)]
                elif tag in ("polygon","polyline"):
                    radii=[math.hypot(float(x)-50,float(y)-50)+sw for x,y in (q.split(",") for q in v["points"].split())]
                elif tag=="path" and key=="sop-maker":
                    # The independently released maker uses absolute straight-line SVG paths only.
                    tokens=re.findall(r"[MLHVZ]|-?\d+(?:\.\d+)?",v["d"])
                    self.assertEqual("".join(tokens),re.sub(r"\s+","",v["d"]))
                    x=y=0.0; sx=sy=0.0; cmd=None
                    while tokens:
                        if tokens[0] in "MLHVZ":cmd=tokens.pop(0)
                        elif cmd is None or cmd=="Z":self.fail("missing path command")
                        if cmd in ("M","L"):
                            x,y=float(tokens.pop(0)),float(tokens.pop(0))
                            if cmd=="M":sx,sy=x,y;cmd="L"
                        elif cmd=="H":x=float(tokens.pop(0))
                        elif cmd=="V":y=float(tokens.pop(0))
                        elif cmd=="Z":x,y=sx,sy
                        else:self.fail("unsupported SOP maker path "+cmd)
                        radii.append(math.hypot(x-50,y-50)+sw)
                elif tag not in ("defs","rect"):
                    self.fail("unexpected vector shape: "+tag)
                self.assertTrue(all(r<=40 for r in radii),key+" crosses maskable safe circle")

    def test_keeps_existing_links_and_versions(self):
        self.assertEqual(self.page.anchors, OFFLINE_LINKS)

    def test_only_current_apps_visible(self):
        self.assertTrue(all(url.startswith("https://") for url in self.page.anchors))
        self.assertNotIn("開啟舊版", self.html)
        self.assertNotIn("舊版資料與主畫面轉移", self.html)
        self.assertIn("https://devilbats80224-pixel.github.io/additive-record-tool/sop/", self.page.anchors)

    def test_build_command_cannot_regenerate_retired_apps(self):
        source = (ROOT / "build_apps.sh").read_text(encoding="utf-8")
        self.assertIn("checks/check_site.py", source)
        self.assertNotIn("build_one", source)
        self.assertNotIn("cp ", source)
        for path in ("gas-chemical-workflow-app/sop", "radiation-armband-v20-app/sop", "general-count-v4-app/sop"):
            self.assertEqual(sorted(x.name for x in (ROOT / path).iterdir()), ["index.html"])

    def test_work_section_links_to_public_root_pages_only(self):
        self.assertEqual(self.page.external, [link for app in WORK_TOOLS for link in [app] + ([WORK_GUIDES[app]] if app in WORK_GUIDES else [])], "launcher must have five exact entry URLs plus only approved live guides, without invites")
        self.assertEqual(self.page.embeds, [])
        for text in ("SOP 管理", "翻譯翻譯", "機台日誌", "料件訂單", "需要連線", "既有私有權限"):
            self.assertIn(text, "".join(self.page.labels))

    def test_retired_audit_not_shipped(self):
        self.assertNotIn("巡檢缺失稽核器", self.html, "the retired tool is still listed")
        self.assertFalse((ROOT / "inspection-audit-app").exists(), "the old direct URL must not ship")

    def test_offline_cards_have_plain_titles_and_specific_descriptions(self):
        self.assertEqual(self.page.offline_headings, [name for name, _ in OFFLINE_TOOLS] + ["離線使用提示"])
        self.assertEqual(self.page.tool_descriptions, [description for _, description in OFFLINE_TOOLS])

    def test_readme_matches_launcher_and_documents_installation(self):
        readme = (ROOT / "README.md").read_text(encoding="utf-8")
        self.assertIn("13 個工具網頁", readme)
        for url in WORK_TOOLS + list(WORK_GUIDES.values()):
            self.assertIn(url, readme)
        for i, (name, description) in enumerate(OFFLINE_TOOLS, 1):
            self.assertIn(f"| {i} | {name} | {description} |", readme)
        for url in OFFLINE_LINKS:
            if "/sop/" in url:
                self.assertIn(url, readme)
        self.assertNotIn("inspection-audit-app", readme)
        self.assertIn("加入主畫面", readme)
