import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { Instrument, InstrumentsRepository } from '../instruments/instruments.repository';
import { WatchlistRepository } from './watchlist.repository';

@Injectable()
export class WatchlistService {
  constructor(
    private readonly watchlist: WatchlistRepository,
    private readonly instruments: InstrumentsRepository,
  ) {}

  list(): Promise<Instrument[]> {
    return this.watchlist.findAll();
  }

  async add(symbol: string): Promise<{ symbol: string }> {
    if (!(await this.instruments.exists(symbol))) {
      throw new NotFoundException({
        code: 'UNKNOWN_SYMBOL',
        message: `No stock with symbol "${symbol}". See GET /instruments for the available stocks.`,
      });
    }
    if (!(await this.watchlist.add(symbol))) {
      throw new ConflictException({
        code: 'ALREADY_ON_WATCHLIST',
        message: `"${symbol}" is already on the watchlist.`,
      });
    }
    return { symbol };
  }

  async remove(symbol: string): Promise<void> {
    if (!(await this.watchlist.remove(symbol))) {
      throw new NotFoundException({
        code: 'NOT_ON_WATCHLIST',
        message: `"${symbol}" is not on the watchlist.`,
      });
    }
  }
}
