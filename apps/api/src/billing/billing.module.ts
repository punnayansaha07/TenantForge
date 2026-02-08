import { Module } from '@nestjs/common';
import { BillingController } from './billing.controller';
import { BillingService } from './billing.service';
import { SupabaseService } from '../common/supabase.service';
import { TenantClientFactory } from '../common/tenant-client.factory';
import { CredentialService } from '../common/credential.service';

@Module({
    controllers: [BillingController],
    providers: [
        BillingService,
        SupabaseService,
        TenantClientFactory,
        CredentialService,
    ],
})
export class BillingModule { }
