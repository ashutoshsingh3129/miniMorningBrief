import unittest
from decimal import Decimal
from pathlib import Path

from price_import.__main__ import read_csv
from price_import.validation import clean_rows

SAMPLE_CSV = Path(__file__).parents[2] / "data" / "sample_prices.csv"

VALID = {
    "date": "2026-12-17", "symbol": "ALPHAENG", "name": "Alpha Engineering Ltd", "sector": "Capital Goods",
    "open": "100", "high": "110", "low": "95", "close": "105.25", "volume": "466000",
}


def clean(*rows):
    return clean_rows(enumerate(rows, start=2))


class CleanRowsTest(unittest.TestCase):
    def test_accepts_a_valid_row_with_exact_decimals(self):
        accepted, skipped = clean(VALID)
        self.assertEqual(skipped, [])
        self.assertEqual(accepted[0].close, Decimal("105.25"))

    def test_skips_invalid_values_with_a_reason(self):
        cases = [
            ({"date": "2026-13-01"}, "date"),
            ({"date": "17/12/2026"}, "date"),
            ({"symbol": " "}, "symbol is missing"),
            ({"volume": ""}, "volume is missing"),
            ({"volume": None}, "volume is missing"),
            ({"volume": "12.5"}, "whole number"),
            ({"volume": "-1"}, "negative"),
            ({"close": "-5"}, "positive price"),
            ({"close": "NaN"}, "positive price"),
            ({"close": "abc"}, "not a number"),
            ({"high": "104"}, "high"),
            ({"low": "101"}, "low"),
        ]
        for change, reason in cases:
            with self.subTest(change):
                accepted, skipped = clean(VALID | change)
                self.assertEqual(accepted, [])
                self.assertIn(reason, skipped[0].reason)

    def test_keeps_the_first_of_two_repeated_rows(self):
        accepted, skipped = clean(VALID, VALID)
        self.assertEqual(len(accepted), 1)
        self.assertIn("exact repeat", skipped[0].reason)

    def test_reports_repeats_that_disagree(self):
        accepted, skipped = clean(VALID, VALID | {"close": "106"})
        self.assertEqual(accepted[0].close, Decimal("105.25"))
        self.assertIn("CONFLICTS", skipped[0].reason)

    def test_an_invalid_row_does_not_block_a_later_valid_row_for_the_same_day(self):
        accepted, skipped = clean(VALID | {"volume": ""}, VALID)
        self.assertEqual(len(accepted), 1)
        self.assertEqual(len(skipped), 1)

    def test_sample_file(self):
        accepted, skipped = read_csv(SAMPLE_CSV)
        self.assertEqual(len(accepted), 441)
        self.assertEqual([skip.line for skip in skipped], [145, 153, 322, 395])


if __name__ == "__main__":
    unittest.main()
