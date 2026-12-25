/** Mirrors the API responses (api/src/brief/brief.presenter.ts). */
export interface Instrument {
  symbol: string;
  name: string;
  sector: string;
}

export type FlagLevel = 'critical' | 'caution' | 'info';

export interface Flag {
  code: string;
  label: string;
  level: FlagLevel;
}

export interface BriefCard extends Instrument {
  status: 'ok' | 'not_enough_history' | 'no_trade';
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

export interface Brief {
  date: string;
  latestDate: string;
  cards: BriefCard[];
}
