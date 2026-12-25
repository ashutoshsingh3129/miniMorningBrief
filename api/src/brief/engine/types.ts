import type Decimal from 'decimal.js';

/** One stock on one trading day. Decimals are exact, so a move of exactly 2% is never read as 1.9999…%. */
export interface PriceBar {
  date: string;
  close: Decimal;
  volume: Decimal;
}

export interface StockHistory {
  symbol: string;
  name: string;
  sector: string;
  /** In any order; bars after the brief date are ignored. */
  bars: PriceBar[];
}

export interface Facts {
  close: Decimal;
  dayChangePct: Decimal;
  /** Null when the stock had no volume at all in the previous 20 days. */
  volumeRatio: Decimal | null;
  high20: Decimal;
  low20: Decimal;
}

export type FlagLevel = 'critical' | 'caution' | 'info';

export interface Flag {
  code: 'LARGE_MOVE' | 'NOTABLE_MOVE' | 'VOLUME_SPIKE' | 'NEW_20_DAY_HIGH' | 'NEW_20_DAY_LOW';
  label: string;
  level: FlagLevel;
}

interface StockIdentity {
  symbol: string;
  name: string;
  sector: string;
}

export type StockBrief = StockIdentity &
  (
    | { status: 'ok'; facts: Facts; flags: Flag[]; sentence: string }
    | { status: 'not_enough_history'; close: Decimal; tradingDays: number; flags: []; sentence: string }
    | { status: 'no_trade'; flags: []; sentence: string }
  );
