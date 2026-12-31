from pathlib import Path
import subprocess
import sys
import tempfile
import unittest
from scripts import ledger as pilot

FIXTURE = Path(__file__).parent / "fixtures" / "synthetic.csv"


class LedgerTest(unittest.TestCase):
    def setUp(self):
        self.rows = pilot.read_ledger(FIXTURE)

    def test_required_fields(self):
        self.assertEqual(len(self.rows), 5)
        for key, invalid in (("participant_code", ""), ("date_utc", "2026-02-29"),
                             ("consent_to_record", "no"), ("assisted", ""),
                             ("outcome", ""), ("tool_seconds", "-1")):
            with self.subTest(key=key), self.assertRaises(ValueError):
                pilot.validate(dict(self.rows[0], **{key: invalid}))

    def test_rejection_never_echoes_input(self):
        with tempfile.TemporaryDirectory() as folder:
            path = Path(folder) / "private-sentinel.csv"
            path.write_text(FIXTURE.read_text() + '\n"private-sentinel', encoding="utf8")
            run = subprocess.run([sys.executable, "scripts/ledger.py", str(path)], capture_output=True)
            self.assertEqual(run.returncode, 1)
            self.assertFalse(run.stdout)
            self.assertNotIn(b"private-sentinel", run.stderr)
