import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Request, Response } from 'express';
import { QueryFailedError } from 'typeorm';

/**
 * Global exception filter — catches every unhandled exception and
 * normalises it into the standard MindLedger API error envelope:
 *
 * ```json
 * {
 *   "success": false,
 *   "statusCode": 400,
 *   "error": "Bad Request",
 *   "message": "...",
 *   "path": "/api/resource",
 *   "timestamp": "2026-01-01T00:00:00.000Z",
 *   "requestId": "abc-123"
 * }
 * ```
 */
@Catch()
export class GlobalExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(GlobalExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    const { status, message, error } = this.resolve(exception);

    const requestId =
      (request.headers['x-request-id'] as string) ||
      (request.headers['x-correlation-id'] as string) ||
      undefined;

    // Log 5xx as errors, 4xx as warnings
    if (status >= 500) {
      this.logger.error(
        `${request.method} ${request.url} → ${status} | ${message}`,
        exception instanceof Error ? exception.stack : undefined,
      );
    } else {
      this.logger.warn(`${request.method} ${request.url} → ${status} | ${message}`);
    }

    response.status(status).json({
      success: false,
      statusCode: status,
      error,
      message,
      path: request.url,
      timestamp: new Date().toISOString(),
      ...(requestId ? { requestId } : {}),
    });
  }

  private resolve(exception: unknown): {
    status: number;
    message: string | string[];
    error: string;
  } {
    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      const body = exception.getResponse();

      if (typeof body === 'string') {
        return { status, message: body, error: exception.name };
      }

      if (typeof body === 'object' && body !== null) {
        const b = body as Record<string, unknown>;
        return {
          status,
          message: (b['message'] as string | string[]) ?? exception.message,
          error: (b['error'] as string) ?? exception.name,
        };
      }

      return { status, message: exception.message, error: exception.name };
    }

    // TypeORM unique-constraint violations → 409
    if (exception instanceof QueryFailedError) {
      const pg = exception as QueryFailedError & { code?: string };
      if (pg.code === '23505') {
        return {
          status: HttpStatus.CONFLICT,
          message: 'A record with these values already exists.',
          error: 'Conflict',
        };
      }
      // Foreign-key violation → 422
      if (pg.code === '23503') {
        return {
          status: HttpStatus.UNPROCESSABLE_ENTITY,
          message: 'Referenced resource does not exist.',
          error: 'Unprocessable Entity',
        };
      }
    }

    // Fallback: unexpected / unhandled error
    return {
      status: HttpStatus.INTERNAL_SERVER_ERROR,
      message: 'An unexpected error occurred. Please try again later.',
      error: 'Internal Server Error',
    };
  }
}
