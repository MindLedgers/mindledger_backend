import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import axios from 'axios';

export type AlertSeverity = 'low' | 'medium' | 'high';

const SEVERITY_EMOJI: Record<AlertSeverity, string> = {
  low: 'ℹ️',
  medium: '⚠️',
  high: '🚨',
};

/**
 * Sends formatted alert messages to a Slack channel via an Incoming Webhook.
 * Silently no-ops when `SLACK_WEBHOOK_URL` is not configured so local
 * development never fails due to a missing webhook.
 */
@Injectable()
export class SlackService {
  private readonly logger = new Logger(SlackService.name);
  private readonly webhookUrl: string | undefined;

  constructor(private readonly configService: ConfigService) {
    this.webhookUrl = this.configService.get<string>('SLACK_WEBHOOK_URL');
  }

  async sendAlert(message: string, severity: AlertSeverity = 'low'): Promise<void> {
    if (!this.webhookUrl) {
      this.logger.debug('SLACK_WEBHOOK_URL not set — skipping alert');
      return;
    }

    const emoji = SEVERITY_EMOJI[severity];
    const payload = {
      text: `${emoji} *MindLedger Alert* (${severity.toUpperCase()})\n${message}`,
    };

    try {
      await axios.post(this.webhookUrl, payload, { timeout: 5_000 });
      this.logger.debug(`Slack alert sent [${severity}]`);
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : String(error);
      this.logger.warn(`Failed to send Slack alert: ${msg}`);
    }
  }
}
