import { formatChange, formatRatio, formatRupees } from '@/lib/format';
import type { BriefCard } from '@/lib/types';

export function StockCard({ card }: { card: BriefCard }) {
  const { facts, flags } = card;
  // The API sends flags highest level first.
  const level = flags[0]?.level ?? 'none';

  return (
    <li className={`card level-${level}`}>
      <div className="card-head">
        <div>
          <h2>{card.symbol}</h2>
          <p className="muted">
            {card.name}, {card.sector}
          </p>
        </div>
        {facts.close !== null && (
          <p className="price">
            {formatRupees(facts.close)}
            {facts.dayChangePct !== null && (
              <span className={changeClass(facts.dayChangePct)}>{formatChange(facts.dayChangePct)}</span>
            )}
          </p>
        )}
      </div>

      <CardStatus card={card} />
      <p className="sentence">{card.sentence}</p>

      {card.status === 'ok' && (
        <dl>
          <Fact label="Volume ratio" value={formatRatio(facts.volumeRatio)} />
          <Fact label="20-day high" value={formatRupees(facts.high20)} />
          <Fact label="20-day low" value={formatRupees(facts.low20)} />
        </dl>
      )}
    </li>
  );
}

function CardStatus({ card }: { card: BriefCard }) {
  if (card.status === 'no_trade') return <p className="status">No data for this date</p>;
  if (card.status === 'not_enough_history') {
    return <p className="status">Not enough history ({card.tradingDays} of 21 trading days)</p>;
  }
  if (card.flags.length === 0) return <p className="muted">No flags</p>;
  return (
    <ul className="flags" aria-label="Flags">
      {card.flags.map((flag) => (
        <li key={flag.code} className={`flag flag-${flag.level}`}>
          <strong>{flag.level}</strong> {flag.label}
        </li>
      ))}
    </ul>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}

function changeClass(percent: number): string {
  if (percent === 0) return 'change';
  return percent > 0 ? 'change up' : 'change down';
}
