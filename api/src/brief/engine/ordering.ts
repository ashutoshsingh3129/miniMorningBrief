import Decimal from 'decimal.js';
import type { FlagLevel, StockBrief } from './types';

const LEVEL_RANK: Record<FlagLevel, number> = { critical: 3, caution: 2, info: 1 };
/** Sorts stocks without a day change after those whose day change is 0%. */
const NO_DAY_CHANGE = new Decimal(-1);

/** Highest flag level first, then biggest move in either direction, then symbol so that ties are stable. */
export function compareBriefs(a: StockBrief, b: StockBrief): number {
  return (
    highestRank(b) - highestRank(a) ||
    moveSize(b).comparedTo(moveSize(a)) ||
    a.symbol.localeCompare(b.symbol)
  );
}

function highestRank(brief: StockBrief): number {
  return Math.max(0, ...brief.flags.map((flag) => LEVEL_RANK[flag.level]));
}

function moveSize(brief: StockBrief): Decimal {
  return brief.status === 'ok' ? brief.facts.dayChangePct.abs() : NO_DAY_CHANGE;
}
