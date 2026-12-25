import { Module } from '@nestjs/common';
import { APP_FILTER } from '@nestjs/core';
import { BriefModule } from './brief/brief.module';
import { ApiExceptionFilter } from './common/api-exception.filter';
import { DatabaseModule } from './database/database.module';
import { InstrumentsModule } from './instruments/instruments.module';
import { WatchlistModule } from './watchlist/watchlist.module';

@Module({
  imports: [DatabaseModule, InstrumentsModule, WatchlistModule, BriefModule],
  providers: [{ provide: APP_FILTER, useClass: ApiExceptionFilter }],
})
export class AppModule {}
