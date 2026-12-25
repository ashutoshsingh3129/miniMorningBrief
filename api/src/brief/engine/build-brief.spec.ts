import Decimal from 'decimal.js';
import { buildBrief } from './build-brief';
import type { PriceBar, StockBrief, StockHistory } from './types';

const BRIEF_DATE = '2026-06-30';

function bar(date: string, close: number | string, volume = 1000): PriceBar {
  return { date, close: new Decimal(close), volume: new Decimal(volume) };
}

/** 20 previous days (1–20 June). Closes swing between 90 and 110, and the last one is `previousClose`. */
function previousBars(previousClose: number | string = 100): PriceBar[] {
  return Array.from({ length: 20 }, (_, i) => {
    const close = i === 5 ? 110 : i === 10 ? 90 : i === 19 ? previousClose : 100;
    return bar(`2026-06-${String(i + 1).padStart(2, '0')}`, close);
  });
}

function stock(symbol: string, bars: PriceBar[]): StockHistory {
  return { symbol, name: `${symbol} Ltd`, sector: 'Test', bars };
}

function briefFor(bars: PriceBar[]): StockBrief {
  return buildBrief(BRIEF_DATE, [stock('TEST', bars)])[0]!;
}

/** A stock closing at `close` on the brief date after a previous close of 100. */
function closingAt(close: number | string, volume = 1000): PriceBar[] {
  return [...previousBars(), bar(BRIEF_DATE, close, volume)];
}

function factsOf(bars: PriceBar[]) {
  const brief = briefFor(bars);
  if (brief.status !== 'ok') throw new Error(`Expected facts, got ${brief.status}`);
  return brief.facts;
}

const flagCodes = (bars: PriceBar[]) => briefFor(bars).flags.map((flag) => flag.code);

describe('facts', () => {
  it('calculates close, day change, volume ratio and 20-day range', () => {
    const facts = factsOf(closingAt(103, 2600));
    expect(facts.close.toNumber()).toBe(103);
    expect(facts.dayChangePct.toNumber()).toBe(3);
    expect(facts.volumeRatio?.toNumber()).toBe(2.6);
    expect(facts.high20.toNumber()).toBe(110);
    expect(facts.low20.toNumber()).toBe(90);
  });

  it('uses only the 20 days before the brief date', () => {
    const bars = [bar('2026-05-31', 500, 999_999), ...closingAt(100), bar('2026-07-01', 1, 999_999)];
    const facts = factsOf(bars);
    expect(facts.high20.toNumber()).toBe(110);
    expect(facts.low20.toNumber()).toBe(90);
    expect(facts.volumeRatio?.toNumber()).toBe(1);
  });

  it('does not depend on the order of the bars', () => {
    expect(factsOf(closingAt(103).reverse())).toEqual(factsOf(closingAt(103)));
  });

  it('has no volume ratio when the previous 20 days had no volume', () => {
    const bars = closingAt(100).map((b) => (b.date === BRIEF_DATE ? b : { ...b, volume: new Decimal(0) }));
    expect(factsOf(bars).volumeRatio).toBeNull();
    expect(briefFor(bars).sentence).toBe('TEST closed at ₹100.00, with a day change of 0.00%.');
  });
});

describe('flags', () => {
  it.each([
    ['1.99% up', '101.99', []],
    ['2% up', '102', ['NOTABLE_MOVE']],
    ['2% down', '98', ['NOTABLE_MOVE']],
    ['4.99% up', '104.99', ['NOTABLE_MOVE']],
    ['5% up', '105', ['LARGE_MOVE']],
    ['5% down', '95', ['LARGE_MOVE']],
  ])('move of %s', (_, close, expected) => {
    expect(flagCodes(closingAt(close))).toEqual(expected);
  });

  it('counts a move of exactly 2% that floating point would read as 1.99…%', () => {
    expect(((204.51 - 200.5) / 200.5) * 100).toBeLessThan(2);
    const bars = [...previousBars('200.50'), bar(BRIEF_DATE, '204.51')];
    expect(flagCodes(bars)).toContain('NOTABLE_MOVE');
  });

  it('does not round a move up to the threshold', () => {
    const bars = [...previousBars('1000'), bar(BRIEF_DATE, '1049.96')];
    expect(flagCodes(bars)).toContain('NOTABLE_MOVE');
    expect(flagCodes(bars)).not.toContain('LARGE_MOVE');
  });

  it.each([
    [1999, []],
    [2000, ['VOLUME_SPIKE']],
  ])('volume of %i against an average of 1000', (volume, expected) => {
    expect(flagCodes(closingAt(100, volume))).toEqual(expected);
  });

  it.each([
    ['equal to the 20-day high', 110, false],
    ['above the 20-day high', 110.01, true],
  ])('close %s', (_, close, expected) => {
    expect(flagCodes(closingAt(close)).includes('NEW_20_DAY_HIGH')).toBe(expected);
  });

  it.each([
    ['equal to the 20-day low', 90, false],
    ['below the 20-day low', 89.99, true],
  ])('close %s', (_, close, expected) => {
    expect(flagCodes(closingAt(close)).includes('NEW_20_DAY_LOW')).toBe(expected);
  });

  it('can raise several flags, highest level first', () => {
    expect(briefFor(closingAt(111, 3000)).flags.map((flag) => [flag.code, flag.level])).toEqual([
      ['LARGE_MOVE', 'critical'],
      ['VOLUME_SPIKE', 'caution'],
      ['NEW_20_DAY_HIGH', 'info'],
    ]);
  });
});

describe('missing data', () => {
  it('says "not enough history" with 20 trading days, and shows no flags', () => {
    const brief = briefFor(closingAt(150, 9000).slice(1));
    expect(brief).toMatchObject({ status: 'not_enough_history', tradingDays: 20, flags: [] });
    expect(brief.sentence).toBe('TEST closed at ₹150.00. Not enough history for the other facts.');
  });

  it('has enough history with 21 trading days', () => {
    expect(briefFor(closingAt(100)).status).toBe('ok');
  });

  it('does not count days after the brief date as history', () => {
    const bars = [...closingAt(100).slice(1), bar('2026-07-01', 100)];
    expect(briefFor(bars).status).toBe('not_enough_history');
  });

  it('does not reuse an older price when the stock did not trade on the brief date', () => {
    const bars = [bar('2026-05-31', 100), ...previousBars()];
    expect(briefFor(bars)).toMatchObject({ status: 'no_trade', flags: [] });
  });
});

describe('sentence', () => {
  it.each([
    ['103.20', 'TEST closed at ₹103.20, up 3.20%, on 2.6 times its 20-day average volume.'],
    ['96.80', 'TEST closed at ₹96.80, down 3.20%, on 2.6 times its 20-day average volume.'],
    ['100', 'TEST closed at ₹100.00, with a day change of 0.00%, on 2.6 times its 20-day average volume.'],
  ])('for a close of %s', (close, expected) => {
    expect(briefFor(closingAt(close, 2600)).sentence).toBe(expected);
  });
});

describe('ordering', () => {
  it('sorts by highest flag level, then size of move in either direction, then symbol', () => {
    const stocks = [
      stock('NOHISTORY', [bar(BRIEF_DATE, 100)]),
      stock('FLAT', closingAt(100)),
      stock('QUIET', closingAt(101)),
      stock('QUIET_B', closingAt(101)),
      // Closes above a 20-day high of 110 with a move of under 2%.
      stock('INFO', [...previousBars('109'), bar(BRIEF_DATE, 111)]),
      stock('SPIKE', closingAt(100.5, 5000)),
      stock('NOTABLE_UP', closingAt(103)),
      stock('NOTABLE_DOWN', closingAt(96)),
      stock('LARGE', closingAt(94)),
    ];
    expect(buildBrief(BRIEF_DATE, stocks).map((brief) => brief.symbol)).toEqual([
      'LARGE',
      'NOTABLE_DOWN',
      'NOTABLE_UP',
      'SPIKE',
      'INFO',
      'QUIET',
      'QUIET_B',
      'FLAT',
      'NOHISTORY',
    ]);
  });
});
