import { Injectable } from '@nestjs/common';

/**
 * Top-level application service.
 */
@Injectable()
export class AppService {
  /**
   * Returns basic runtime info for the root status endpoint.
   */
  getStatus(): Record<string, unknown> {
    return {
      message: 'MindLedger API is running',
      version: process.env.npm_package_version ?? '1.0',
      environment: process.env.NODE_ENV ?? 'development',
      timestamp: new Date().toISOString(),
      uptime: Math.floor(process.uptime()),
    };
  }
}
