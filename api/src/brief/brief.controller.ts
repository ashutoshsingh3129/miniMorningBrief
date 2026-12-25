import { Controller, Get, Query } from '@nestjs/common';
import { OptionalDatePipe } from '../common/optional-date.pipe';
import type { BriefResponse } from './brief.presenter';
import { BriefService } from './brief.service';

@Controller('brief')
export class BriefController {
  constructor(private readonly brief: BriefService) {}

  @Get()
  get(@Query('date', OptionalDatePipe) date?: string): Promise<BriefResponse> {
    return this.brief.getBrief(date);
  }
}
