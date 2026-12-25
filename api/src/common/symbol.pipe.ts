import { BadRequestException, Injectable, PipeTransform } from '@nestjs/common';

const SYMBOL_PATTERN = /^[A-Z0-9&_-]{1,20}$/;

/** Accepts a stock symbol in any case and returns it trimmed and upper-cased. */
@Injectable()
export class SymbolPipe implements PipeTransform<unknown, string> {
  transform(value: unknown): string {
    const symbol = typeof value === 'string' ? value.trim().toUpperCase() : '';
    if (!SYMBOL_PATTERN.test(symbol)) {
      throw new BadRequestException({
        code: 'INVALID_SYMBOL',
        message: '"symbol" is required: 1 to 20 letters, digits, "&", "_" or "-".',
      });
    }
    return symbol;
  }
}
