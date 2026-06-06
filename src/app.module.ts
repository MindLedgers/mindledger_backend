import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ScheduleModule } from '@nestjs/schedule';
import { EventEmitterModule } from '@nestjs/event-emitter';

import { AppController } from './app.controller';
import { AppService } from './app.service';
import { SlackService } from './slack.service';

import { getDatabaseConfig } from './config/database.config';
import { loadFeatureFlags } from './config/feature-flags.config';

// Infrastructure
import { SessionModule } from './session/session.module';
import { CachingModule } from './caching/caching.module';
import { ReadReplicaModule } from './database/read-replica';
import { IndexOptimizationModule } from './database/index-optimization/index-optimization.module';
import { ShardingModule } from './sharding/sharding.module';
import { DataRetentionModule } from './data-retention/data-retention.module';

// Core features
import { AuthModule } from './auth/auth.module';
import { UsersModule } from './users/users.module';
import { CoursesModule } from './courses/courses.module';
import { NotificationsModule } from './notifications/notifications.module';
import { MessagingModule } from './messaging/messaging.module';
import { PaymentMethodsModule } from './payments/payment-methods/payment-methods.module';
import { InvoicesModule } from './payments/invoices/invoices.module';
import { PayoutsModule } from './payments/payouts/payouts.module';
import { ReportingModule } from './payments/reporting/reporting.module';
import { SearchModule } from './search/search.module';
import { AnalyticsModule } from './analytics/analytics.module';

// Supporting features
import { GamificationModule } from './gamification/gamification.module';
import { AchievementsModule } from './achievements/achievements.module';
import { ForumModule } from './forum/forum.module';
import { DashboardModule } from './dashboard/dashboard.module';
import { RecommendationsModule } from './recommendations/recommendations.module';
import { EmailModule } from './email-marketing/email.module';

// Platform
import { RateLimitingModule } from './rate-limiting/rate-limiting.module';
import { QuotaGuard } from './rate-limiting/guards/quota.guard';
import { HealthModule } from './health/health.module';
import { MonitoringModule } from './monitoring/monitoring.module';
import { DebuggingModule } from './debugging/debugging.module';
import { CanaryModule } from './canary/canary.module';
import { IncidentManagementModule } from './incident-management/incident-management.module';
import { GatewayModule } from './gateway/gateway.module';
import { DataPipelineModule } from './data-pipeline/data-pipeline.module';
import { IdempotencyModule } from './common/modules/idempotency.module';
import { DeepLinkModule } from './deep-link/deep-link.module';
import { ModerationModule } from './moderation/moderation.module';
import { I18nModule as AppI18nModule } from './i18n/i18n.module';
import { AuditLogModule } from './audit-log/audit-log.module';

const featureFlags = loadFeatureFlags();

@Module({
  imports: [
    // ── Global config & scheduling ────────────────────────────────
    ConfigModule.forRoot({ isGlobal: true }),
    TypeOrmModule.forRoot(getDatabaseConfig()),
    ScheduleModule.forRoot(),
    EventEmitterModule.forRoot({ wildcard: false, delimiter: '.', global: true }),

    // ── Database layer ────────────────────────────────────────────
    ReadReplicaModule,
    IndexOptimizationModule,
    ShardingModule,
    DataRetentionModule,

    // ── Auth & sessions ───────────────────────────────────────────
    SessionModule,
    ...(featureFlags.ENABLE_AUTH ? [AuthModule] : []),

    // ── Caching ───────────────────────────────────────────────────
    ...(featureFlags.ENABLE_CACHING ? [CachingModule] : []),

    // ── Rate limiting ─────────────────────────────────────────────
    ...(featureFlags.ENABLE_RATE_LIMITING ? [RateLimitingModule] : []),

    // ── Core domain modules ───────────────────────────────────────
    UsersModule,
    CoursesModule,
    ...(featureFlags.ENABLE_NOTIFICATIONS ? [NotificationsModule] : []),
    MessagingModule,
    ...(featureFlags.ENABLE_PAYMENTS ? [InvoicesModule, PaymentMethodsModule, PayoutsModule, ReportingModule] : []),

    // ── Search & analytics ────────────────────────────────────────
    ...(featureFlags.ENABLE_SEARCH ? [SearchModule] : []),
    AnalyticsModule,

    // ── Engagement & learning ─────────────────────────────────────
    ...(featureFlags.ENABLE_GAMIFICATION ? [GamificationModule, AchievementsModule] : []),
    ForumModule,
    DashboardModule,
    RecommendationsModule,
    ...(featureFlags.ENABLE_EMAIL_MARKETING ? [EmailModule] : []),

    // ── Platform & ops ────────────────────────────────────────────
    HealthModule,
    MonitoringModule,
    DebuggingModule,
    CanaryModule,
    IncidentManagementModule,
    GatewayModule,
    DataPipelineModule,
    IdempotencyModule,
    DeepLinkModule,
    AppI18nModule,
    AuditLogModule,
    ...(featureFlags.ENABLE_MODERATION ? [ModerationModule] : []),
  ],
  controllers: [AppController],
  providers: [
    AppService,
    SlackService,
    ...(featureFlags.ENABLE_RATE_LIMITING
      ? [{ provide: APP_GUARD, useClass: QuotaGuard }]
      : []),
  ],
})
export class AppModule {}
