import { Module, NestModule, MiddlewareConsumer } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ThrottlerModule, ThrottlerGuard } from '@nestjs/throttler';
import { APP_GUARD } from '@nestjs/core';
import { CommonModule } from './common/common.module';
import { TenantMonitoringMiddleware } from './common/monitoring.middleware';
import { AuthModule } from './auth/auth.module';
import { OrganizationsModule } from './organizations/organizations.module';
import { BillingModule } from './billing/billing.module';
import { RealtimeModule } from './realtime/realtime.module';
import { ProductsModule } from './products/products.module';
import { SchemaModule } from './schema/schema.module';
import { BackupModule } from './backup/backup.module';

@Module({
    imports: [
        ConfigModule.forRoot({
            isGlobal: true,
        }),
        ThrottlerModule.forRoot([{
            ttl: 60000,
            limit: 100,
        }]),
        CommonModule,
        AuthModule,
        OrganizationsModule,
        BillingModule,
        RealtimeModule,
        ProductsModule,
        SchemaModule,
        BackupModule,
    ],
    controllers: [],
    providers: [
        {
            provide: APP_GUARD,
            useClass: ThrottlerGuard,
        },
    ],
})
export class AppModule implements NestModule {
    configure(consumer: MiddlewareConsumer) {
        consumer
            .apply(TenantMonitoringMiddleware)
            .forRoutes('*');
    }
}
