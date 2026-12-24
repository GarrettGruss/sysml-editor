import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent.parent / "src"))
from meter import fee_cents


class FeeTest(unittest.TestCase):
    def test_started_hour_is_charged(self):
        self.assertEqual(fee_cents(61), 500)

    def test_short_stay_is_free(self):
        self.assertEqual(fee_cents(10), 0)

    def test_negative_is_refused(self):
        with self.assertRaises(ValueError):
            fee_cents(-1)
