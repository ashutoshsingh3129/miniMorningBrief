import type Decimal from 'decimal.js';
import type { Facts } from './types';

const rupees = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function factsSentence(symbol: string, facts: Facts): string {
  const parts = [`${symbol} closed at ${formatRupees(facts.close)}`, describeChange(facts.dayChangePct)];
  if (facts.volumeRatio) {
    parts.push(`on ${facts.volumeRatio.toFixed(1)} times its 20-day average volume`);
  }
  return `${parts.join(', ')}.`;
}

export function notEnoughHistorySentence(symbol: string, close: Decimal): string {
  return `${symbol} closed at ${formatRupees(close)}. Not enough history for the other facts.`;
}

export function noTradeSentence(symbol: string): string {
  return `${symbol} has no price data for this date.`;
}

function describeChange(dayChangePct: Decimal): string {
  const size = dayChangePct.abs().toFixed(2);
  // Avoids "up 0.00%" when the change is zero or rounds to zero.
  if (size === '0.00') return 'with a day change of 0.00%';
  return `${dayChangePct.isPositive() ? 'up' : 'down'} ${size}%`;
}

function formatRupees(amount: Decimal): string {
  return rupees.format(amount.toNumber());
}
