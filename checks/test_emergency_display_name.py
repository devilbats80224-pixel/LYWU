import json
import re
import subprocess
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
TITLE = "緊急應變資訊整合系統"


class EmergencyNameTest(unittest.TestCase):
    def test_direct_pages_rename_title_and_preserve_legacy_configuration(self):
        for entry in ("index.html", "index.single.html"):
            with self.subTest(entry=entry):
                source = (ROOT / "f20-emergency-info-app" / entry).read_text(encoding="utf-8")
                old_title = "F20" + TITLE
                self.assertEqual(re.search(r"<title>(.*?)</title>", source)[1], TITLE)
                self.assertIn(f'id="appTitle" class="title">{TITLE}</h1>', source)
                fragments = re.findall(
                    r'^      (?:var (?:STORAGE_KEY|DEFAULT_TITLE) = .*?;|function (?:loadState|normalizeTitle|parseImportedSettings)\(.*?\n      })',
                    source, re.M | re.S,
                )
                fixtures = json.dumps({"title": old_title, "activeTabId": "crew", "tabs": [
                    {"id": "crew", "name": "交接", "source": "https://example.invalid/manual"}
                ]}, ensure_ascii=False)
                js = """
                const assert = require('node:assert/strict');
                let fixture = %s;
                const localStorage = { getItem(key) {
                  assert.equal(key, "f20_emergency_hub_config_v1");
                  return JSON.stringify(fixture);
                }};
                const normalizeName = name => name;
                const normalizeTabsForState = tabs => tabs;
                %s
                const original = JSON.stringify(fixture);
                assert.equal(loadState().title, %s);
                assert.equal(loadState().activeTabId, 'crew');
                assert.equal(loadState().tabs[0].source, 'https://example.invalid/manual');
                assert.equal(JSON.stringify(fixture), original);
                for (const legacy of [%s, %s]) {
                  const backup = {schema:'f20_emergency_hub_config',config:{...fixture,title:legacy}};
                  assert.equal(parseImportedSettings(JSON.stringify(backup)).title, %s);
                }
                fixture.title = "我自己設定的名稱";
                assert.equal(loadState().title, fixture.title);
                assert.equal(parseImportedSettings(JSON.stringify(fixture)).title, fixture.title);
                """ % (fixtures, "\n".join(fragments), json.dumps(TITLE), json.dumps(old_title),
                       json.dumps("F20 " + TITLE), json.dumps(TITLE))
                run = subprocess.run(["node", "-"], input=js, text=True, capture_output=True, check=False)
                self.assertEqual(run.returncode, 0, run.stderr)
