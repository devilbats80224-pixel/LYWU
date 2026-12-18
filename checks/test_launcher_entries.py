import unittest
from html.parser import HTMLParser
from pathlib import Path

WORK_TOOLS = [
    "https://devilbats80224-pixel.github.io/sop-browser/",
    "https://devilbats80224-pixel.github.io/offline-manual-translator/",
    "https://machine-logbook-beta.vercel.app/",
]
OLD_LINKS = [
    "./gas-detector-app/index.single.html?v=20260308a",
    "./gas-leak-response-app/index.single.html?v=20260319b",
    "./照片去背合成助手.html",
    "./inspection-audit-app/index.single.html?v=20260312a",
    "./f20-emergency-info-app/index.single.html?v=20260329a",
    "./general-count-v4-app/index.single.html?v=20260413b",
    "./general-count-v4-app/sop/index.html?v=20260418a",
    "./radiation-armband-v20-app/index.single.html?v=20260308a",
    "./radiation-armband-v20-app/sop/index.html?v=20260509a",
    "./gas-chemical-workflow-app/index.single.html?v=20260416d",
    "./gas-chemical-workflow-app/sop/index.html?v=20260417a",
    "./additive-record-tool/index.single.html?v=20260425a",
]


class Launcher(HTMLParser):
    def __init__(self):
        super().__init__()
        self.active = False
        self.anchors = []
        self.external = []
        self.embeds = []
        self.labels = []

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag == "section" and attrs.get("id") == "work-tools":
            self.active = True
        if tag == "a":
            collection = self.external if self.active else self.anchors
            collection.append(attrs.get("href"))
        if self.active and tag in {"iframe", "script", "object", "embed", "form"}:
            self.embeds.append(tag)

    def handle_endtag(self, tag):
        if self.active and tag == "section":
            self.active = False

    def handle_data(self, data):
        if self.active:
            self.labels.append(data)


class LauncherTest(unittest.TestCase):
    def setUp(self):
        self.page = Launcher()
        self.page.feed((Path(__file__).resolve().parent.parent / "index.html").read_text(encoding="utf-8"))

    def test_keeps_existing_links_and_versions(self):
        self.assertEqual(self.page.anchors, OLD_LINKS)

    def test_work_section_links_to_public_root_pages_only(self):
        self.assertEqual(self.page.external, WORK_TOOLS, "launcher must have three exact entry URLs without invites")
        self.assertEqual(self.page.embeds, [])
        for text in ("SOP 管理", "翻譯翻譯", "機台日誌", "需要連線"):
            self.assertIn(text, "".join(self.page.labels))
