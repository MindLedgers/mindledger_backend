import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';

export const SKIP_TRANSFORM_KEY = 'skipResponseTransform';

/**
 * Wraps every successful response in the standard MindLedger API envelope:
 *
 * ```json
 * {
 *   "success": true,
 *   "statusCode": 200,
 *   "data": { ... },
 *   "timestamp": "2026-01-01T00:00:00.000Z",
 *   "requestId": "abc-123"   // only when X-Request-ID header is present
 * }
 * ```
 *
 * Attach `@SetMetadata(SKIP_TRANSFORM_KEY, true)` to any controller/handler
 * that should stream raw bytes (e.g. file downloads, SSE endpoints).
 */
@Injectable()
export class ResponseTransformInterceptor<T>
  implements NestInterceptor<T, unknown>
{
  constructor(private readonly reflector: Reflector) {}

  intercept(context: ExecutionContext, next: CallHandler<T>): Observable<unknown> {
    const skip = this.reflector.getAllAndOverride<boolean>(SKIP_TRANSFORM_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (skip) {
      return next.handle();
    }

    const request = context.switchToHttp().getRequest<{
      headers: Record<string, string | string[] | undefined>;
    }>();

    const requestId =
      (request.headers['x-request-id'] as string) ||
      (request.headers['x-correlation-id'] as string) ||
      undefined;

    const statusCode = context.switchToHttp().getResponse<{ statusCode: number }>().statusCode;

    return next.handle().pipe(
      map((data) => ({
        success: true,
        statusCode,
        data: data ?? null,
        timestamp: new Date().toISOString(),
        ...(requestId ? { requestId } : {}),
      })),
    );
  }
}
