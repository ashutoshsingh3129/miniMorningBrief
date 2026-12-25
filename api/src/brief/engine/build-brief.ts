import { calculateFacts, REQUIRED_DAYS } from './facts';
import { evaluateFlags } from './flags';
import { compareBriefs } from './ordering';
import { factsSentence, noTradeSentence, notEnoughHistorySentence } from './sentence';
import type { StockBrief, StockHistory } from './types';

/** The brief engine: price history in, ordered briefs out. No database, clock or network. */
export function buildBrief(date: string, stocks: StockHistory[]): StockBrief[] {
  return stocks.map((stock) => buildStockBrief(date, stock)).sort(compareBriefs);
}

function buildStockBrief(date: string, { symbol, name, sector, bars }: StockHistory): StockBrief {
  const identity = { symbol, name, sector };
  const history = bars.filter((bar) => bar.date <= date).sort((a, b) => a.date.localeCompare(b.date));
  const today = history.at(-1);

  if (today?.date !== date) {
    return { ...identity, status: 'no_trade', flags: [], sentence: noTradeSentence(symbol) };
  }
  if (history.length < REQUIRED_DAYS) {
    return {
      ...identity,
      status: 'not_enough_history',
      close: today.close,
      tradingDays: history.length,
      flags: [],
      sentence: notEnoughHistorySentence(symbol, today.close),
    };
  }

  const facts = calculateFacts(history.slice(-REQUIRED_DAYS));
  return { ...identity, status: 'ok', facts, flags: evaluateFlags(facts), sentence: factsSentence(symbol, facts) };
}
