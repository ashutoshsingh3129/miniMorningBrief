import { BadRequestException, Injectable, PipeTransform } from '@nestjs/common';

/** Accepts a missing date, or a real calendar date written as YYYY-MM-DD. */
@Injectable()
export class OptionalDatePipe implements PipeTransform<unknown, string | undefined> {
  transform(value: unknown): string | undefined {
    if (value === undefined) return undefined;
    if (typeof value !== 'string' || !isCalendarDate(value)) {
      throw new BadRequestException({
        code: 'INVALID_DATE',
        message: '"date" must be a real date in YYYY-MM-DD format, for example 2026-12-17.',
      });
    }
    return value;
  }
}

function isCalendarDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00Z`);
  // JavaScript rolls 2026-02-30 over to 2 March, so check that the date survives a round trip.
  // Year 0000 is valid in JavaScript but not in PostgreSQL.
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().startsWith(value) && value >= '0001';
}
