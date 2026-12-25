"""Writes clean price rows to PostgreSQL."""

import psycopg

from .validation import PriceRow

UPSERT_INSTRUMENT = """
    INSERT INTO instruments (symbol, name, sector) VALUES (%s, %s, %s)
    ON CONFLICT (symbol) DO UPDATE SET name = EXCLUDED.name, sector = EXCLUDED.sector
"""

# An existing row is updated only if a value changed, so the row count shows what the run really did.
UPSERT_PRICE = """
    INSERT INTO daily_prices AS p (symbol, trade_date, open, high, low, close, volume)
    VALUES (%s, %s, %s, %s, %s, %s, %s)
    ON CONFLICT (symbol, trade_date) DO UPDATE
       SET open = EXCLUDED.open, high = EXCLUDED.high, low = EXCLUDED.low,
           close = EXCLUDED.close, volume = EXCLUDED.volume
     WHERE (p.open, p.high, p.low, p.close, p.volume) IS DISTINCT FROM
           (EXCLUDED.open, EXCLUDED.high, EXCLUDED.low, EXCLUDED.close, EXCLUDED.volume)
"""


def save_rows(database_url: str, rows: list[PriceRow]) -> int:
    """Saves everything in one transaction and returns how many price rows were added or changed."""
    instruments = {row.symbol: (row.symbol, row.name, row.sector) for row in rows}
    prices = [
        (row.symbol, row.trade_date, row.open, row.high, row.low, row.close, row.volume) for row in rows
    ]
    with psycopg.connect(database_url) as connection, connection.cursor() as cursor:
        cursor.executemany(UPSERT_INSTRUMENT, list(instruments.values()))
        cursor.executemany(UPSERT_PRICE, prices)
        return cursor.rowcount
