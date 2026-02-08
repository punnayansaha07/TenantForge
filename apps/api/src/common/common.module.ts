import { Global, Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { CredentialService } from './credential.service';
import { SupabaseService } from './supabase.service';
import { TenantClientFactory } from './tenant-client.factory';

@Global()
@Module({
    imports: [ConfigModule],
    providers: [
        CredentialService,
        SupabaseService,
        TenantClientFactory,
    ],
    exports: [
        CredentialService,
        SupabaseService,
        TenantClientFactory,
    ],
})
export class CommonModule { }
