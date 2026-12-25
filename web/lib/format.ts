const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const rupees = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' });

const NOT_AVAILABLE = '–';

/** "2026-12-17" becomes "17 Dec 2026". Works on the text, so time zones cannot shift the day. */
export function formatDate(isoDate: string): string {
  const [year, month, day] = isoDate.split('-').map(Number);
  return `${day} ${MONTHS[month - 1]} ${year}`;
}

export function formatRupees(amount: number | null): string {
  return amount === null ? NOT_AVAILABLE : rupees.format(amount);
}

export function formatChange(percent: number | null): string {
  if (percent === null) return NOT_AVAILABLE;
  const sign = percent > 0 ? '+' : percent < 0 ? '−' : '';
  return `${sign}${Math.abs(percent).toFixed(2)}%`;
}

export function formatRatio(ratio: number | null): string {
  return ratio === null ? NOT_AVAILABLE : `${ratio.toFixed(2)}×`;
}
