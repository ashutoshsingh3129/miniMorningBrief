import Link from 'next/link';
import { DatePicker } from '@/components/date-picker';
import { StockCard } from '@/components/stock-card';
import { ApiError, getBrief } from '@/lib/api';
import { formatDate } from '@/lib/format';
import type { Brief } from '@/lib/types';

interface Props {
  searchParams: Promise<{ date?: string | string[] }>;
}

export default async function BriefPage({ searchParams }: Props) {
  const { date } = await searchParams;
  const requestedDate = Array.isArray(date) ? date[0] : date;
  const result = await loadBrief(requestedDate);

  if ('error' in result) {
    return (
      <>
        <h1>Brief</h1>
        <DatePicker date={requestedDate} />
        <p className="notice" role="alert">
          {result.error}
        </p>
        <Link href="/">Go to the latest brief</Link>
      </>
    );
  }

  const { brief } = result;
  return (
    <>
      <h1>Data as of {formatDate(brief.date)}</h1>
      <DatePicker date={brief.date} latestDate={brief.latestDate} />
      {brief.cards.length === 0 ? (
        <p className="notice">
          Your watchlist is empty. <Link href="/watchlist">Add stocks</Link> to see their brief.
        </p>
      ) : (
        <ul className="cards">
          {brief.cards.map((card) => (
            <StockCard key={card.symbol} card={card} />
          ))}
        </ul>
      )}
    </>
  );
}

/** Turns errors the user can act on (such as a date with no data) into a message. Others reach error.tsx. */
async function loadBrief(date?: string): Promise<{ brief: Brief } | { error: string }> {
  try {
    return { brief: await getBrief(date || undefined) };
  } catch (error) {
    if (error instanceof ApiError) return { error: error.message };
    throw error;
  }
}
