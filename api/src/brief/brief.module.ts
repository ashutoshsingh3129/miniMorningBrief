import { Module } from '@nestjs/common';
import { BriefController } from './brief.controller';
import { BriefRepository } from './brief.repository';
import { BriefService } from './brief.service';

@Module({
  controllers: [BriefController],
  providers: [BriefRepository, BriefService],
})
export class BriefModule {}
