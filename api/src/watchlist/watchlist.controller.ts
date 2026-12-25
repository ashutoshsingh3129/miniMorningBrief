import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Param, Post } from '@nestjs/common';
import { SymbolPipe } from '../common/symbol.pipe';
import type { Instrument } from '../instruments/instruments.repository';
import { WatchlistService } from './watchlist.service';

@Controller('watchlist')
export class WatchlistController {
  constructor(private readonly watchlist: WatchlistService) {}

  @Get()
  list(): Promise<Instrument[]> {
    return this.watchlist.list();
  }

  @Post()
  add(@Body('symbol', SymbolPipe) symbol: string): Promise<{ symbol: string }> {
    return this.watchlist.add(symbol);
  }

  @Delete(':symbol')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Param('symbol', SymbolPipe) symbol: string): Promise<void> {
    return this.watchlist.remove(symbol);
  }
}
