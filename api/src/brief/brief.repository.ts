import { Injectable } from '@nestjs/common';
import Decimal from 'decimal.js';
import { DatabaseService } from '../database/database.service';
import { REQUIRED_DAYS } from './engine/facts';
import type { StockHistory } from './engine/types';

interface HistoryRow {
  symbol: string;
  name: string;
  sector: string;
  // Null when the stock has no prices on or before the brief date.
  date: string | null;
  close: string | null;
  volume: string | null;
}

@Injectable()
export class BriefRepository {
  constructor(private readonly db: DatabaseService) {}

  async latestDate(): Promise<string | null> {
    const rows = await this.db.query<{ date: string | null }>(
      'SELECT max(trade_date)::text AS date FROM daily_prices',
    );
    return rows[0]?.date ?? null;
  }

  async hasDataFor(date: string): Promise<boolean> {
    const rows = await this.db.query('SELECT 1 FROM daily_prices WHERE trade_date = $1 LIMIT 1', [date]);
    return rows.length > 0;
  }

  /** Each watchlist stock with only as many recent days as the engine needs. */
  async watchlistHistory(date: string): Promise<StockHistory[]> {
    const rows = await this.db.query<HistoryRow>(
      `SELECT i.symbol, i.name, i.sector,
              p.trade_date::text AS date, p.close::text AS close, p.volume::text AS volume
         FROM watchlist w
         JOIN instruments i USING (symbol)
         LEFT JOIN LATERAL (
           SELECT trade_date, close, volume
             FROM daily_prices
            WHERE symbol = w.symbol AND trade_date <= $1
            ORDER BY trade_date DESC
            LIMIT $2
         ) p ON true`,
      [date, REQUIRED_DAYS],
    );
    return groupBySymbol(rows);
  }
}

function groupBySymbol(rows: HistoryRow[]): StockHistory[] {
  const stocks = new Map<string, StockHistory>();
  for (const { symbol, name, sector, date, close, volume } of rows) {
    const stock = stocks.get(symbol) ?? { symbol, name, sector, bars: [] };
    stocks.set(symbol, stock);
    if (date !== null && close !== null && volume !== null) {
      stock.bars.push({ date, close: new Decimal(close), volume: new Decimal(volume) });
    }
  }
  return [...stocks.values()];
}
