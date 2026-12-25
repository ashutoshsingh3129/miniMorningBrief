'use server';

import { revalidatePath } from 'next/cache';
import { addToWatchlist, ApiError, removeFromWatchlist } from '@/lib/api';

export async function addStock(symbol: string): Promise<string | null> {
  return changeWatchlist(() => addToWatchlist(symbol));
}

export async function removeStock(symbol: string): Promise<string | null> {
  return changeWatchlist(() => removeFromWatchlist(symbol));
}

/** Runs the change and returns an error message, or null if it worked. */
async function changeWatchlist(change: () => Promise<unknown>): Promise<string | null> {
  let error: string | null = null;
  try {
    await change();
  } catch (cause) {
    error = cause instanceof ApiError ? cause.message : 'Could not update the watchlist. Please try again.';
  }
  // Also after an error: the list may have changed in another tab.
  revalidatePath('/', 'layout');
  return error;
}
