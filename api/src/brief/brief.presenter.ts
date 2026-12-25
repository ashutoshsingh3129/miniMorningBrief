import type Decimal from 'decimal.js';
import type { Flag, StockBrief } from './engine/types';

export interface BriefCard {
  symbol: string;
  name: string;
  sector: string;
  status: StockBrief['status'];
  /** Trading days available, sent only when there are too few. */
  tradingDays?: number;
  facts: {
    close: number | null;
    dayChangePct: number | null;
    volumeRatio: number | null;
    high20: number | null;
    low20: number | null;
  };
  flags: Flag[];
  sentence: string;
}

export interface BriefResponse {
  date: string;
  latestDate: string;
  cards: BriefCard[];
}

/** Rounds for display. This runs after flags and ordering, which use the exact values. */
export function toBriefCard(brief: StockBrief): BriefCard {
  const facts = brief.status === 'ok' ? brief.facts : null;
  return {
    symbol: brief.symbol,
    name: brief.name,
    sector: brief.sector,
    status: brief.status,
    ...(brief.status === 'not_enough_history' && { tradingDays: brief.tradingDays }),
    facts: {
      close: round(brief.status === 'not_enough_history' ? brief.close : facts?.close),
      dayChangePct: round(facts?.dayChangePct),
      volumeRatio: round(facts?.volumeRatio),
      high20: round(facts?.high20),
      low20: round(facts?.low20),
    },
    flags: brief.flags,
    sentence: brief.sentence,
  };
}

function round(value: Decimal | null | undefined): number | null {
  return value ? value.toDecimalPlaces(2).toNumber() : null;
}
