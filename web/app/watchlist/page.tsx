import { WatchlistRow } from '@/components/watchlist-row';
import { getInstruments, getWatchlist } from '@/lib/api';

// The page depends on live data, so it must not be rendered at build time.
export const dynamic = 'force-dynamic';

export default async function WatchlistPage() {
  const [instruments, watchlist] = await Promise.all([getInstruments(), getWatchlist()]);
  const followed = new Set(watchlist.map((stock) => stock.symbol));

  return (
    <>
      <h1>Watchlist</h1>
      <p className="muted">
        Following {followed.size} of {instruments.length} stocks.
      </p>
      {instruments.length === 0 ? (
        <p className="notice">No stocks yet. Run the import job to load the sample data.</p>
      ) : (
        <ul className="rows">
          {instruments.map((stock) => (
            <WatchlistRow key={stock.symbol} stock={stock} followed={followed.has(stock.symbol)} />
          ))}
        </ul>
      )}
    </>
  );
}
