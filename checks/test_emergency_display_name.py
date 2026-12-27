import unittest
from pathlib import Path
ROOT=Path(__file__).resolve().parent.parent
class EmergencyNameTest(unittest.TestCase):
    def test_legacy_route_remains_reachable_but_no_longer_runs_old_application(self):
        for entry in ("index.html","index.single.html"):
            page=(ROOT/"f20-emergency-info-app"/entry).read_text(encoding="utf-8")
            self.assertIn("<title>緊急應變資訊整合系統</title>",page)
            self.assertIn('id="current-link" aria-disabled="true"',page)
            self.assertIn('src="./migration.mjs"',page)
            self.assertNotIn('id="appTitle"',page)
            self.assertNotIn('localStorage.setItem',page)
