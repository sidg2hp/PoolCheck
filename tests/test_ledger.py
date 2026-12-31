from pathlib import Path
import subprocess
import sys
import tempfile
import unittest
from unittest.mock import patch
from datetime import date
from hashlib import sha256
from scripts import ledger as pilot

FIXTURE = Path(__file__).parent / "fixtures" / "synthetic.csv"


class LedgerTest(unittest.TestCase):
    def setUp(self):
        clock = patch.object(pilot, "utc_today", return_value=date(2026, 12, 31))
        clock.start()
        self.addCleanup(clock.stop)
        self.rows = pilot.read_ledger(FIXTURE)

    def test_mixed_sessions(self):
        # Two A checks and one B check. C is a sample and D stopped.
        result = pilot.report(self.rows)
        self.assertEqual([result[k] for k in ("completed_checks", "excluded", "dropouts")], [3, 1, 1])
        team = dict(self.rows[0], team_or_sample="yes")
        example = dict(self.rows[0], own_records="no")
        self.assertEqual(pilot.report([team, example])["completed_checks"], 0)

    def test_repeated_anonymous_and_linked_codes(self):
        rows = self.rows + self.rows + [dict(self.rows[0], participant_code=c) for c in ("X", "Y", "ANON")]
        result = pilot.report(rows, merges=[["X", "Y"], ["A", "X"]])
        self.assertEqual(result["testers"], 2)
        self.assertEqual(result["anonymous_feedback"], 1)
        self.assertEqual(pilot.report(self.rows * 2)["completed_checks"], 3)
        for code in ("ANON", "MISSING"):
            with self.assertRaises(ValueError):
                pilot.report(rows, merges=[["A", code]])

    def test_return_is_a_person_on_a_later_utc_day(self):
        first, later = self.rows[:2]
        same = dict(first, return_kind="new")
        self.assertEqual(pilot.report([first, same])["returning"], 0)
        self.assertEqual(pilot.report([first, dict(later, return_kind="first")])["returning"], 0)
        third = dict(later, date_utc="2026-12-22", participant_code="Z", return_kind="new")
        fourth = dict(later, date_utc="2026-12-23")
        result = pilot.report([third, fourth, later, first], merges=[["Z", "A"]])
        self.assertEqual([result[k] for k in ("returning", "new_payout", "follow_up")], [1, 1, 1])

    def test_outcomes_and_first_paired_times(self):
        later = dict(self.rows[1], manual_seconds="500", tool_seconds="300", helpful_next_step="no")
        partial = dict(self.rows[0], participant_code="E", manual_seconds="", helpful_next_step="unknown")
        report = pilot.report([later, partial] + self.rows)
        self.assertEqual([report[k] for k in ("helpful", "unhelpful", "assisted")], [1, 2, 1])
        self.assertEqual(report["paired_testers"], 2)
        self.assertEqual(report["manual_median_seconds"], 77.5)
        self.assertEqual(report["tool_median_seconds"], 67.5)
        self.assertIsNone(pilot.report([partial])["manual_median_seconds"])

    def test_withdrawal_rebuilds_every_measure_across_aliases(self):
        rows = self.rows + [dict(self.rows[0], participant_code="X")]
        result = pilot.report(rows, merges=[["X", "A"]], withdrawn=["X"])
        self.assertEqual(result, pilot.report(self.rows[2:]))

    def test_reference_requires_current_specific_permission(self):
        row = dict(self.rows[0], approved_public_evidence_url="https://example.org/review")
        for consent in ("", "no", "yes"):
            row["consent_to_quote"] = consent
            self.assertEqual(pilot.report([row])["references_for_review"], int(consent == "yes"))
        self.assertEqual(pilot.report([dict(row, participant_code="ANON")])["references_for_review"], 0)
        alias = dict(row, participant_code="X")
        denied = pilot.report([alias, row], merges=[["X", "A"]], revoked=["X"])
        self.assertEqual(denied["references_for_review"], 0)
        self.assertEqual(denied["testers"], 1)
        self.assertEqual(pilot.report([row, dict(alias, consent_to_quote="no")])["references_for_review"], 0)
        with self.assertRaises(ValueError):
            pilot.validate(dict(row, approved_public_evidence_url="javascript:bad"))

    def test_threshold_and_complement(self):
        stats = pilot.report(self.rows)
        self.assertEqual(pilot.public_summary(stats), {"testers": None})
        for hits in (1, 4, 5, 6, 9, 10):
            output = pilot.public_summary(dict(stats, testers=10, helpful=hits, paired_testers=hits))
            self.assertEqual("helpful" in output, hits == 5)
            self.assertEqual("paired_testers" in output, hits == 5)
            self.assertEqual("tool_median_seconds" in output, hits == 5)
            self.assertNotIn("completed_checks", output)

    def test_public_schema_rejects_identifiers_and_raw_data(self):
        stats = pilot.report(self.rows)
        for field, value in (("participant_code", "A"), ("rows", self.rows),
                             ("testers", "ABC"), ("assisted", True), ("manual_median_seconds", ["A"])):
            with self.assertRaises(ValueError):
                pilot.public_summary(dict(stats, **{field: value}))
        with self.assertRaises(ValueError):
            pilot.export(self.rows, {})
        self.assertEqual(pilot.export([], {}), {"testers": 0})

    def test_abcd_rehearsal_is_private(self):
        result = pilot.report(self.rows)
        self.assertEqual([result[k] for k in ("testers", "returning", "dropouts", "assisted", "excluded")],
                         [2, 1, 1, 1, 1])
        with self.assertRaises(ValueError):
            pilot.render(self.rows, {})

    def test_review_binds_the_exact_public_fragment(self):
        empty = pilot.render([], {})
        self.assertIn("No reports yet", empty)
        self.assertIn("2026-12-31", empty)
        group = [dict(self.rows[0], source_channel="pilot", participant_code="PRIVATE" + str(i),
                      assisted="yes" if i < 5 else "no") for i in range(10)]
        limited = pilot.render(group[:1], {})
        self.assertIn("Limited reports", limited)
        full = pilot.render(group, {})
        self.assertIn("Distinct testers</dt><dd>10", full)
        self.assertIn("Received assistance</dt><dd>5", full)
        self.assertNotIn("PRIVATE", full)
        self.assertNotIn("Reported a useful next step", full)
        with tempfile.TemporaryDirectory() as folder:
            path = Path(folder) / "evidence.html"
            markers = "<!-- evidence:start --><!-- evidence:end -->"
            path.write_text(markers, encoding="utf8")
            digest = sha256(empty.encode()).hexdigest()
            with self.assertRaises(ValueError):
                pilot.update_page(path, full, digest)
            self.assertEqual(path.read_text(), markers)
            pilot.update_page(path, empty, digest)
            self.assertIn(empty, path.read_text())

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
