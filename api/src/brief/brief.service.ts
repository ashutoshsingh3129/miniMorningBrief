import { Injectable, NotFoundException } from '@nestjs/common';
import { BriefResponse, toBriefCard } from './brief.presenter';
import { BriefRepository } from './brief.repository';
import { buildBrief } from './engine/build-brief';

@Injectable()
export class BriefService {
  constructor(private readonly repository: BriefRepository) {}

  async getBrief(requestedDate?: string): Promise<BriefResponse> {
    const latestDate = await this.repository.latestDate();
    if (!latestDate) {
      throw new NotFoundException({ code: 'NO_DATA', message: 'No price data has been imported yet.' });
    }

    const date = requestedDate ?? latestDate;
    if (!(await this.repository.hasDataFor(date))) {
      throw new NotFoundException({
        code: 'NO_DATA_FOR_DATE',
        message: `No price data for ${date}. It may be a weekend or holiday. The latest date is ${latestDate}.`,
      });
    }

    const stocks = await this.repository.watchlistHistory(date);
    return { date, latestDate, cards: buildBrief(date, stocks).map(toBriefCard) };
  }
}
