import type { Facts, Flag } from './types';

const LARGE_MOVE_PCT = 5;
const NOTABLE_MOVE_PCT = 2;
const VOLUME_SPIKE_RATIO = 2;

/** Applies the written flag rules. Flags come back ordered from highest level to lowest. */
export function evaluateFlags(facts: Facts): Flag[] {
  const moveSize = facts.dayChangePct.abs();
  const flags: Flag[] = [];

  if (moveSize.gte(LARGE_MOVE_PCT)) {
    flags.push({ code: 'LARGE_MOVE', label: 'Large move', level: 'critical' });
  } else if (moveSize.gte(NOTABLE_MOVE_PCT)) {
    flags.push({ code: 'NOTABLE_MOVE', label: 'Notable move', level: 'caution' });
  }
  if (facts.volumeRatio?.gte(VOLUME_SPIKE_RATIO)) {
    flags.push({ code: 'VOLUME_SPIKE', label: 'Volume spike', level: 'caution' });
  }
  if (facts.close.gt(facts.high20)) {
    flags.push({ code: 'NEW_20_DAY_HIGH', label: 'New 20-day high', level: 'info' });
  }
  if (facts.close.lt(facts.low20)) {
    flags.push({ code: 'NEW_20_DAY_LOW', label: 'New 20-day low', level: 'info' });
  }
  return flags;
}
