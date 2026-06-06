import { Controller, Get } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { SkipQuota } from './rate-limiting/decorators/quota.decorator';
import { AppService } from './app.service';

@ApiTags('App')
@SkipQuota()
@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

  @Get()
  @ApiOperation({ summary: 'API status and version info' })
  @ApiResponse({
    status: 200,
    description: 'API is running',
    schema: {
      example: {
        message: 'MindLedger API is running',
        version: '1.0',
        environment: 'production',
        timestamp: '2026-01-01T00:00:00.000Z',
        uptime: 42.3,
      },
    },
  })
  getStatus() {
    return this.appService.getStatus();
  }
}
