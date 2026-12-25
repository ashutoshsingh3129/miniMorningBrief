"""Turns raw CSV rows into clean price rows, or says why a row was skipped."""

from collections.abc import Iterable, Mapping
from dataclasses import dataclass
from datetime import date, datetime
from decimal import Decimal, InvalidOperation

COLUMNS = ("date", "symbol", "name", "sector", "open", "high", "low", "close", "volume")


@dataclass(frozen=True)
class PriceRow:
    trade_date: date
    symbol: str
    name: str
    sector: str
    open: Decimal
    high: Decimal
    low: Decimal
    close: Decimal
    volume: int


@dataclass(frozen=True)
class SkippedRow:
    line: int
    reason: str
    raw: Mapping[str, str | None]


class InvalidRow(ValueError):
    pass


def clean_rows(
    numbered_rows: Iterable[tuple[int, Mapping[str, str | None]]],
) -> tuple[list[PriceRow], list[SkippedRow]]:
    """Splits rows into accepted and skipped. The first valid row for a stock and date wins."""
    accepted: dict[tuple[str, date], PriceRow] = {}
    skipped: list[SkippedRow] = []

    for line, raw in numbered_rows:
        try:
            row = parse_row(raw)
            key = (row.symbol, row.trade_date)
            if key in accepted:
                raise InvalidRow(_describe_repeat(row, accepted[key]))
            accepted[key] = row
        except InvalidRow as error:
            skipped.append(SkippedRow(line, str(error), raw))

    return list(accepted.values()), skipped


def parse_row(raw: Mapping[str, str | None]) -> PriceRow:
    row = PriceRow(
        trade_date=_parse_date(_text(raw, "date")),
        symbol=_text(raw, "symbol").upper(),
        name=_text(raw, "name"),
        sector=_text(raw, "sector"),
        open=_parse_price(raw, "open"),
        high=_parse_price(raw, "high"),
        low=_parse_price(raw, "low"),
        close=_parse_price(raw, "close"),
        volume=_parse_volume(raw),
    )
    _check_price_range(row)
    return row


def _text(raw: Mapping[str, str | None], column: str) -> str:
    value = (raw.get(column) or "").strip()
    if not value:
        raise InvalidRow(f"{column} is missing")
    return value


def _parse_date(value: str) -> date:
    try:
        return datetime.strptime(value, "%Y-%m-%d").date()
    except ValueError:
        raise InvalidRow(f"date {value!r} is not a real YYYY-MM-DD date") from None


def _parse_price(raw: Mapping[str, str | None], column: str) -> Decimal:
    value = _text(raw, column)
    try:
        price = Decimal(value)
    except InvalidOperation:
        raise InvalidRow(f"{column} {value!r} is not a number") from None
    # Decimal also accepts "NaN" and "Infinity".
    if not price.is_finite() or price <= 0:
        raise InvalidRow(f"{column} {value!r} is not a positive price")
    return price


def _parse_volume(raw: Mapping[str, str | None]) -> int:
    value = _text(raw, "volume")
    try:
        volume = int(value)
    except ValueError:
        raise InvalidRow(f"volume {value!r} is not a whole number") from None
    if volume < 0:
        raise InvalidRow(f"volume {value!r} is negative")
    return volume


def _check_price_range(row: PriceRow) -> None:
    if row.high < max(row.open, row.low, row.close):
        raise InvalidRow(f"high {row.high} is below another price of the day")
    if row.low > min(row.open, row.close):
        raise InvalidRow(f"low {row.low} is above another price of the day")


def _describe_repeat(row: PriceRow, kept: PriceRow) -> str:
    kind = "exact repeat of" if row == kept else "CONFLICTS with"
    return f"{kind} an earlier row for {row.symbol} on {row.trade_date}"
