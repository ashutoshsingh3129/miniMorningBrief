import Decimal from 'decimal.js';
import type { Facts, PriceBar } from './types';

export const LOOKBACK_DAYS = 20;
/** The brief date itself plus the previous 20 trading days. */
export const REQUIRED_DAYS = LOOKBACK_DAYS + 1;

/** @param bars exactly REQUIRED_DAYS bars, oldest first, ending on the brief date. */
export function calculateFacts(bars: PriceBar[]): Facts {
  const today = bars.at(-1);
  const previousDays = bars.slice(0, -1);
  const previousDay = previousDays.at(-1);
  if (bars.length !== REQUIRED_DAYS || !today || !previousDay) {
    throw new Error(`Expected ${REQUIRED_DAYS} bars, got ${bars.length}`);
  }

  const previousCloses = previousDays.map((bar) => bar.close);
  return {
    close: today.close,
    dayChangePct: today.close.minus(previousDay.close).div(previousDay.close).times(100),
    volumeRatio: volumeRatio(today, previousDays),
    high20: Decimal.max(...previousCloses),
    low20: Decimal.min(...previousCloses),
  };
}

function volumeRatio(today: PriceBar, previousDays: PriceBar[]): Decimal | null {
  const average = Decimal.sum(...previousDays.map((bar) => bar.volume)).div(previousDays.length);
  return average.isZero() ? null : today.volume.div(average);
}
