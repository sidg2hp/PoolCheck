from pathlib import Path
from unittest import TestCase
from scripts.audit import audit


class BundleTest(TestCase):
    def test_mutations(self):
        files = {p.name: p.read_text(encoding="utf8") for p in Path(".").iterdir()
                 if p.suffix in (".html", ".js", ".css") or p.name in ("LICENSE", "guide.md")}
        audit(files)
        for key, value in [("index.html", files["index.html"].replace("#duplicate", "#gone")),
                           ("guide.md", files["guide.md"].replace("index.html#", "missing.html#")),
                           ("LICENSE", ""), ("private.csv", ""), ("evidence.html", "undated"),
                           ("leak.js", "participant_code")]:
            with self.subTest(key=key), self.assertRaises(ValueError):
                audit({**files, key: value})
