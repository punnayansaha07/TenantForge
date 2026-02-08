import { Module } from '@nestjs/common';
import { SchemaController } from './schema.controller';
import { SchemaService } from './schema.service';
import { SupabaseService } from '../common/supabase.service';
import { TenantClientFactory } from '../common/tenant-client.factory';
import { CredentialService } from '../common/credential.service';

@Module({
    controllers: [SchemaController],
    providers: [SchemaService, SupabaseService, TenantClientFactory, CredentialService],
    exports: [SchemaService],
})
export class SchemaModule { }
