import { Module } from '@nestjs/common';
import { ProductsController } from './products.controller';
import { ProductsService } from './products.service';
import { SupabaseService } from '../common/supabase.service';
import { CredentialService } from '../common/credential.service';
import { TenantClientFactory } from '../common/tenant-client.factory';

@Module({
    controllers: [ProductsController],
    providers: [ProductsService, SupabaseService, CredentialService, TenantClientFactory],
    exports: [ProductsService],
})
export class ProductsModule { }
