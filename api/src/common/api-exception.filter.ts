import { ArgumentsHost, Catch, ExceptionFilter, HttpException, HttpStatus, Logger } from '@nestjs/common';
import type { Response } from 'express';

interface ErrorBody {
  code: string;
  message: string;
}

/** Gives every error response the same shape: { code, message }. */
@Catch()
export class ApiExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(ApiExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const response = host.switchToHttp().getResponse<Response>();

    if (exception instanceof HttpException) {
      response.status(exception.getStatus()).json(toErrorBody(exception));
      return;
    }

    this.logger.error(exception);
    response
      .status(HttpStatus.INTERNAL_SERVER_ERROR)
      .json({ code: 'INTERNAL_ERROR', message: 'Something went wrong. Please try again.' });
  }
}

function toErrorBody(exception: HttpException): ErrorBody {
  const body = exception.getResponse();
  const code =
    typeof body === 'object' && 'code' in body
      ? String(body.code)
      : (HttpStatus[exception.getStatus()] ?? 'ERROR');
  return { code, message: exception.message };
}
