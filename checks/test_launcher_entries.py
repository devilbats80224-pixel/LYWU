import unittest
from html.parser import HTMLParser
from pathlib import Path

WORK_TOOLS = [
    "https://devilbats80224-pixel.github.io/sop-browser/",
    "https://devilbats80224-pixel.github.io/offline-manual-translator/",
    "https://machine-logbook-beta.vercel.app/",
    "https://parts-order-log.vercel.app/",
]
OFFLINE_LINKS = [
    "./gas-detector-app/index.single.html?v=20260308a",
    "./gas-leak-response-app/index.single.html?v=20260319b",
    "./照片去背合成助手.html",
    "https://devilbats80224-pixel.github.io/f20-emergency-info-app/",
    "https://devilbats80224-pixel.github.io/f20-emergency-info-app/sop/",
    "./f20-emergency-info-app/index.single.html?v=20261218b",
    "https://devilbats80224-pixel.github.io/construction-report-organizer/",
    "https://devilbats80224-pixel.github.io/construction-report-organizer/sop/",
    "./general-count-v4-app/index.single.html?v=20260413b",
    "./radiation-armband-v20-app/index.single.html?v=20260308a",
    "./radiation-armband-v20-app/sop/index.html?v=20260509a",
    "./gas-chemical-workflow-app/index.single.html?v=20260416d",
    "./gas-chemical-workflow-app/sop/index.html?v=20260417a",
    "https://devilbats80224-pixel.github.io/additive-record-tool/",
    "./additive-record-tool/index.single.html?v=20260425a",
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
        if tag == "section" and attrs.get("id") == "work-tools":
            self.active = True
        if not self.active and (tag == "h2" or (tag == "p" and "tool-description" in attrs.get("class", "").split())):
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
            if tag == "h2":
                self.offline_headings.append(value)
            elif tag == "p":
                self.tool_descriptions.append(value)
            self.capture = None
        if self.active and tag == "section":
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

    def test_keeps_existing_links_and_versions(self):
        self.assertEqual(self.page.anchors, OFFLINE_LINKS)

    def test_migration_preserves_legacy_link_and_warns_about_standalone_storage(self):
        self.assertEqual(self.html.count("舊版資料與主畫面轉移"), 3)
        self.assertEqual(self.html.count("新安裝的主畫面 App 可能有獨立儲存空間"), 3)
        self.assertIn("完整 JSON 備份（含圖片）", self.html)

    def test_work_section_links_to_public_root_pages_only(self):
        self.assertEqual(self.page.external, WORK_TOOLS, "launcher must have four exact entry URLs without invites")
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
        self.assertIn("4 個獨立的工作網頁", readme)
        for url in WORK_TOOLS:
            self.assertIn(url, readme)
        for i, (name, description) in enumerate(OFFLINE_TOOLS, 1):
            self.assertIn(f"| {i} | {name} | {description} |", readme)
        for url in OFFLINE_LINKS:
            if "/sop/" in url:
                self.assertIn(url, readme)
        self.assertNotIn("inspection-audit-app", readme)
        self.assertIn("加入主畫面", readme)
