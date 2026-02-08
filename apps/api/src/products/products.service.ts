import { Injectable, NotFoundException, BadRequestException, ConflictException } from '@nestjs/common';
import { SupabaseService } from '../common/supabase.service';
import { CredentialService } from '../common/credential.service';
import { TenantClientFactory } from '../common/tenant-client.factory';
import { CreateProductDto, UpdateProductDto, UpdateCredentialsDto, CreatePricingDto } from './dto';

@Injectable()
export class ProductsService {
    constructor(
        private supabaseService: SupabaseService,
        private credentialService: CredentialService,
        private tenantClientFactory: TenantClientFactory,
    ) { }

    async createProduct(
        organizationId: string,
        dto: CreateProductDto,
        userId: string,
        accessToken: string,
        ip?: string,
        userAgent?: string,
    ) {
        const supabase = this.supabaseService.getUserClient(accessToken);

        // Check if slug is already taken
        const { data: existing } = await supabase
            .from('products')
            .select('id')
            .eq('slug', dto.slug)
            .single();

        if (existing) {
            throw new ConflictException('Product slug already exists');
        }

        // Encrypt sensitive credentials
        const supabaseAnonKeyEncrypted = this.credentialService.encrypt(dto.supabase_anon_key);
        const supabaseServiceKeyEncrypted = this.credentialService.encrypt(dto.supabase_service_key);
        const stripeSecretKeyEncrypted = this.credentialService.encrypt(dto.stripe_secret_key);
        const stripeWebhookSecretEncrypted = dto.stripe_webhook_secret
            ? this.credentialService.encrypt(dto.stripe_webhook_secret)
            : null;
        const supabaseDbPasswordEncrypted = dto.supabase_db_password
            ? this.credentialService.encrypt(dto.supabase_db_password)
            : null;

        // Create product
        const { data: product, error } = await supabase
            .from('products')
            .insert({
                organization_id: organizationId,
                name: dto.name,
                slug: dto.slug,
                description: dto.description,
                supabase_url: dto.supabase_url,
                supabase_anon_key_encrypted: supabaseAnonKeyEncrypted,
                supabase_service_key_encrypted: supabaseServiceKeyEncrypted,
                supabase_db_password_encrypted: supabaseDbPasswordEncrypted,
                supabase_region: dto.supabase_region || 'us-east-1',
                stripe_secret_key_encrypted: stripeSecretKeyEncrypted,
                stripe_webhook_secret_encrypted: stripeWebhookSecretEncrypted,
                stripe_publishable_key: dto.stripe_publishable_key,
            })
            .select()
            .single();

        if (error) {
            throw new BadRequestException(`Failed to create product: ${error.message}`);
        }

        // Log credential creation
        await this.logCredentialAccess(product.id, userId, 'update', 'supabase', true, ip, userAgent);
        await this.logCredentialAccess(product.id, userId, 'update', 'stripe', true, ip, userAgent);

        return this.sanitizeProduct(product);
    }

    async getProducts(organizationId: string, accessToken: string) {
        const supabase = this.supabaseService.getUserClient(accessToken);

        const { data: products, error } = await supabase
            .from('products')
            .select('*')
            .eq('organization_id', organizationId)
            .order('created_at', { ascending: false });

        if (error) {
            throw new BadRequestException(`Failed to fetch products: ${error.message}`);
        }

        return products.map(p => this.sanitizeProduct(p));
    }

    async getProduct(productId: string, accessToken: string) {
        const supabase = this.supabaseService.getUserClient(accessToken);

        const { data: product, error } = await supabase
            .from('products')
            .select('*')
            .eq('id', productId)
            .single();

        if (error || !product) {
            throw new NotFoundException('Product not found');
        }

        return this.sanitizeProduct(product);
    }

    async updateProduct(
        productId: string,
        dto: UpdateProductDto,
        userId: string,
        accessToken: string,
    ) {
        const supabase = this.supabaseService.getUserClient(accessToken);

        const { data: product, error } = await supabase
            .from('products')
            .update(dto)
            .eq('id', productId)
            .select()
            .single();

        if (error) {
            throw new BadRequestException(`Failed to update product: ${error.message}`);
        }

        return this.sanitizeProduct(product);
    }

    async updateCredentials(
        productId: string,
        dto: UpdateCredentialsDto,
        userId: string,
        accessToken: string,
        ip?: string,
        userAgent?: string,
    ) {
        const supabase = this.supabaseService.getUserClient(accessToken);

        const updates: any = {};

        // Encrypt new credentials if provided
        if (dto.supabase_url) updates.supabase_url = dto.supabase_url;
        if (dto.supabase_region) updates.supabase_region = dto.supabase_region;
        if (dto.supabase_anon_key) {
            updates.supabase_anon_key_encrypted = this.credentialService.encrypt(dto.supabase_anon_key);
        }
        if (dto.supabase_service_key) {
            updates.supabase_service_key_encrypted = this.credentialService.encrypt(dto.supabase_service_key);
        }
        if (dto.supabase_db_password) {
            updates.supabase_db_password_encrypted = this.credentialService.encrypt(dto.supabase_db_password);
        }
        if (dto.stripe_secret_key) {
            updates.stripe_secret_key_encrypted = this.credentialService.encrypt(dto.stripe_secret_key);
        }
        if (dto.stripe_webhook_secret) {
            updates.stripe_webhook_secret_encrypted = this.credentialService.encrypt(dto.stripe_webhook_secret);
        }
        if (dto.stripe_publishable_key) {
            updates.stripe_publishable_key = dto.stripe_publishable_key;
        }

        const { data: product, error } = await supabase
            .from('products')
            .update(updates)
            .eq('id', productId)
            .select()
            .single();

        if (error) {
            throw new BadRequestException(`Failed to update credentials: ${error.message}`);
        }

        // Clear cached clients
        this.tenantClientFactory.clearCache(productId);

        // Log credential update
        if (dto.supabase_anon_key || dto.supabase_service_key || dto.supabase_url) {
            await this.logCredentialAccess(productId, userId, 'update', 'supabase', true, ip, userAgent);
        }
        if (dto.stripe_secret_key || dto.stripe_webhook_secret) {
            await this.logCredentialAccess(productId, userId, 'update', 'stripe', true, ip, userAgent);
        }

        return this.sanitizeProduct(product);
    }

    async validateCredentials(
        productId: string,
        userId: string,
        accessToken: string,
        ip?: string,
        userAgent?: string,
    ) {
        const supabase = this.supabaseService.getUserClient(accessToken);

        // Validate Supabase connection
        const supabaseValid = await this.tenantClientFactory.validateSupabaseConnection(productId);
        await this.logCredentialAccess(productId, userId, 'validate', 'supabase', supabaseValid, ip, userAgent);

        // Validate Stripe connection
        const stripeValid = await this.tenantClientFactory.validateStripeConnection(productId);
        await this.logCredentialAccess(productId, userId, 'validate', 'stripe', stripeValid, ip, userAgent);

        // Update product status
        const connectionStatus = supabaseValid && stripeValid ? 'healthy' : 'failed';
        await supabase
            .from('products')
            .update({
                credentials_validated_at: new Date().toISOString(),
                last_connection_test_at: new Date().toISOString(),
                connection_status: connectionStatus,
            })
            .eq('id', productId);

        return {
            supabase: supabaseValid,
            stripe: stripeValid,
            overall: connectionStatus,
        };
    }

    async deleteProduct(productId: string, accessToken: string) {
        const supabase = this.supabaseService.getUserClient(accessToken);

        const { error } = await supabase
            .from('products')
            .delete()
            .eq('id', productId);

        if (error) {
            throw new BadRequestException(`Failed to delete product: ${error.message}`);
        }

        // Clear cached clients
        this.tenantClientFactory.clearCache(productId);

        return { success: true };
    }

    // Pricing management
    async createPricing(productId: string, dto: CreatePricingDto, accessToken: string) {
        const supabase = this.supabaseService.getUserClient(accessToken);

        const { data: pricing, error } = await supabase
            .from('product_pricing')
            .insert({
                product_id: productId,
                ...dto,
                features: dto.features || [],
            })
            .select()
            .single();

        if (error) {
            throw new BadRequestException(`Failed to create pricing: ${error.message}`);
        }

        return pricing;
    }

    async getPricing(productId: string, accessToken: string) {
        const supabase = this.supabaseService.getUserClient(accessToken);

        const { data: pricing, error } = await supabase
            .from('product_pricing')
            .select('*')
            .eq('product_id', productId)
            .order('price_amount', { ascending: true });

        if (error) {
            throw new BadRequestException(`Failed to fetch pricing: ${error.message}`);
        }

        return pricing;
    }

    // Helper methods
    private sanitizeProduct(product: any) {
        // Remove encrypted credentials from response
        const {
            supabase_anon_key_encrypted,
            supabase_service_key_encrypted,
            supabase_db_password_encrypted,
            stripe_secret_key_encrypted,
            stripe_webhook_secret_encrypted,
            ...sanitized
        } = product;

        return {
            ...sanitized,
            has_supabase_credentials: !!supabase_anon_key_encrypted,
            has_stripe_credentials: !!stripe_secret_key_encrypted,
        };
    }

    private async logCredentialAccess(
        productId: string,
        userId: string,
        action: string,
        credentialType: string,
        success: boolean,
        ip?: string,
        userAgent?: string,
        errorMessage?: string,
    ) {
        const supabase = this.supabaseService.getServiceClient();

        await supabase.from('credential_audit_log').insert({
            product_id: productId,
            user_id: userId,
            action,
            credential_type: credentialType,
            success,
            ip_address: ip,
            user_agent: userAgent,
            error_message: errorMessage,
        });
    }
}
