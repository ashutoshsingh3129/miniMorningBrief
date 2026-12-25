import 'server-only';
import type { Brief, Instrument } from './types';

/** An error the API explained, safe to show to the user. */
export class ApiError extends Error {
  constructor(
    readonly code: string,
    message: string,
  ) {
    super(message);
  }
}

export const getInstruments = () => request<Instrument[]>('/instruments');

export const getWatchlist = () => request<Instrument[]>('/watchlist');

export const getBrief = (date?: string) =>
  request<Brief>(date ? `/brief?date=${encodeURIComponent(date)}` : '/brief');

export const addToWatchlist = (symbol: string) =>
  request<{ symbol: string }>('/watchlist', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ symbol }),
  });

export const removeFromWatchlist = (symbol: string) =>
  request<void>(`/watchlist/${encodeURIComponent(symbol)}`, { method: 'DELETE' });

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const baseUrl = process.env.API_URL ?? 'http://localhost:4000';
  const response = await fetch(`${baseUrl}${path}`, { ...init, cache: 'no-store' });
  if (response.status === 204) return undefined as T;

  const body = await response.json();
  if (response.status >= 500) throw new Error(`API ${path} failed: ${body.message}`);
  if (!response.ok) throw new ApiError(body.code, body.message);
  return body as T;
}
