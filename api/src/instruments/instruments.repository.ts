import { Injectable } from '@nestjs/common';
import { DatabaseService } from '../database/database.service';

export interface Instrument {
  symbol: string;
  name: string;
  sector: string;
}

@Injectable()
export class InstrumentsRepository {
  constructor(private readonly db: DatabaseService) {}

  findAll(): Promise<Instrument[]> {
    return this.db.query<Instrument>('SELECT symbol, name, sector FROM instruments ORDER BY symbol');
  }

  async exists(symbol: string): Promise<boolean> {
    const rows = await this.db.query('SELECT 1 FROM instruments WHERE symbol = $1', [symbol]);
    return rows.length > 0;
  }
}
