"""Usage: python -m price_import path/to/prices.csv"""

import argparse
import csv
import logging
import os
import sys
from pathlib import Path

from .store import save_rows
from .validation import COLUMNS, PriceRow, SkippedRow, clean_rows

log = logging.getLogger("price_import")


def main() -> int:
    logging.basicConfig(level=logging.INFO, format="%(levelname)s %(message)s")
    parser = argparse.ArgumentParser(description="Load a daily price CSV into PostgreSQL.")
    parser.add_argument("csv_path", type=Path)
    csv_path = parser.parse_args().csv_path

    database_url = os.environ.get("DATABASE_URL")
    if not database_url:
        log.error("DATABASE_URL is not set. See .env.example.")
        return 1

    rows, skipped = read_csv(csv_path)
    for skip in skipped:
        log.warning("Skipped line %d: %s | %s", skip.line, skip.reason, dict(skip.raw))
    if not rows:
        log.error("No valid rows in %s", csv_path)
        return 1

    changed = save_rows(database_url, rows)
    log.info(
        "Read %d rows: %d valid, %d skipped. %d added or changed, %d already up to date.",
        len(rows) + len(skipped), len(rows), len(skipped), changed, len(rows) - changed,
    )
    return 0


def read_csv(path: Path) -> tuple[list[PriceRow], list[SkippedRow]]:
    # utf-8-sig also reads files saved by Excel, which start with a byte order mark.
    with path.open(encoding="utf-8-sig", newline="") as file:
        reader = csv.DictReader(file)
        missing = set(COLUMNS) - set(reader.fieldnames or [])
        if missing:
            raise SystemExit(f"{path} is missing columns: {', '.join(sorted(missing))}")
        return clean_rows((reader.line_num, raw) for raw in reader)


if __name__ == "__main__":
    sys.exit(main())
