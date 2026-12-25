'use client';

import { useActionState } from 'react';
import { addStock, removeStock } from '@/app/watchlist/actions';
import type { Instrument } from '@/lib/types';

export function WatchlistRow({ stock, followed }: { stock: Instrument; followed: boolean }) {
  const [error, submit, pending] = useActionState(
    () => (followed ? removeStock(stock.symbol) : addStock(stock.symbol)),
    null,
  );
  const action = followed ? 'Remove' : 'Add';

  return (
    <li>
      <div>
        <h2>{stock.symbol}</h2>
        <p className="muted">
          {stock.name}, {stock.sector}
        </p>
        {error && (
          <p className="row-error" role="alert">
            {error}
          </p>
        )}
      </div>
      <form action={submit}>
        <button
          type="submit"
          className={followed ? 'secondary' : undefined}
          disabled={pending}
          aria-label={`${action} ${stock.symbol}`}
        >
          {action}
        </button>
      </form>
    </li>
  );
}
