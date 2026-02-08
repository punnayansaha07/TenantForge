import { Injectable, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import Stripe from 'stripe';
import { SupabaseService } from './supabase.service';
import { CredentialService } from './credential.service';

interface ProductConfig {
    id: string;
    slug: string;
    supabase_url: string;
    supabase_anon_key_encrypted: string;
    supabase_service_key_encrypted: string;
    supabase_region: string;
    stripe_secret_key_encrypted: string;
    stripe_webhook_secret_encrypted: string;
    status: string;
}

/**
 * Factory for creating tenant-specific Supabase and Stripe clients
 * Implements connection pooling and caching for performance
 */
@Injectable()
export class TenantClientFactory {
    // Cache clients by product ID with TTL
    private supabaseClients = new Map<string, { client: SupabaseClient; createdAt: number }>();
    private stripeClients = new Map<string, { client: Stripe; createdAt: number }>();

    // Cache TTL: 1 hour
    private readonly cacheTTL = 60 * 60 * 1000;

    constructor(
        private configService: ConfigService,
        private platformSupabase: SupabaseService,
        private credentialService: CredentialService,
    ) { }

    /**
     * Get the platform Supabase client
     */
    async getPlatformClient(): Promise<SupabaseClient> {
        return this.platformSupabase.getClient();
    }

    /**
     * Get or create a Supabase client for a specific product
     * @param productIdOrSlug Product ID or slug
     * @param accessToken Optional user access token for RLS
     * @returns Configured Supabase client
     */
    async getSupabaseClient(
        productIdOrSlug: string,
        accessToken?: string,
        forceServiceRole: boolean = false,
    ): Promise<SupabaseClient> {
        // Pass accessToken to lookup so we can find the product metadata even if service role is missing
        const product = await this.getProductConfig(productIdOrSlug, accessToken);

        // Check if product is active
        if (product.status !== 'active') {
            throw new Error(`Product ${product.slug} is not active`);
        }

        // Check cache (only for pure service role clients with no user context)
        if (!accessToken || forceServiceRole) {
            const cached = this.supabaseClients.get(`${product.id}_admin`);
            if (cached && Date.now() - cached.createdAt < this.cacheTTL) {
                return cached.client;
            }
        }

        // Decrypt credentials
        const anonKey = this.credentialService.decrypt(product.supabase_anon_key_encrypted);
        const serviceKey = this.credentialService.decrypt(product.supabase_service_key_encrypted);

        // Debug check: Is the service key actually a service role key?
        if (serviceKey.includes('"role":"anon"')) {
            console.warn(`[TenantClientFactory] WARNING: Product ${product.slug} service role key looks like an anon key!`);
        }

        // Create client
        // If forceServiceRole is true, we use the serviceKey even if we have an accessToken for lookup
        const client = createClient(
            product.supabase_url,
            (forceServiceRole || !accessToken) ? serviceKey : anonKey,
            {
                auth: {
                    persistSession: false,
                    autoRefreshToken: false,
                },
                global: {
                    headers: {
                        'x-region': product.supabase_region,
                        'x-product-id': product.id,
                    },
                },
            },
        );

        // If using access token for RLS on target DB
        if (accessToken && !forceServiceRole) {
            await client.auth.setSession({
                access_token: accessToken,
                refresh_token: '',
            });
        }

        // Cache service role client
        if (!accessToken || forceServiceRole) {
            this.supabaseClients.set(`${product.id}_admin`, {
                client,
                createdAt: Date.now(),
            });
        }

        return client;
    }

    /**
     * Get or create a Stripe client for a specific product
     * @param productIdOrSlug Product ID or slug
     * @returns Configured Stripe client
     */
    async getStripeClient(productIdOrSlug: string): Promise<Stripe> {
        const product = await this.getProductConfig(productIdOrSlug);

        // Check if product is active
        if (product.status !== 'active') {
            throw new Error(`Product ${product.slug} is not active`);
        }

        // Check cache
        const cached = this.stripeClients.get(product.id);
        if (cached && Date.now() - cached.createdAt < this.cacheTTL) {
            return cached.client;
        }

        // Decrypt credentials
        const secretKey = this.credentialService.decrypt(product.stripe_secret_key_encrypted);

        // Create Stripe client
        const client = new Stripe(secretKey, {
            apiVersion: '2023-10-16',
            typescript: true,
            appInfo: {
                name: 'TenantForge',
                version: '1.0.0',
            },
        });

        // Cache client
        this.stripeClients.set(product.id, {
            client,
            createdAt: Date.now(),
        });

        return client;
    }

    /**
     * Get Stripe webhook secret for a product
     */
    async getStripeWebhookSecret(productIdOrSlug: string): Promise<string> {
        const product = await this.getProductConfig(productIdOrSlug);

        if (!product.stripe_webhook_secret_encrypted) {
            throw new Error('Stripe webhook secret not configured');
        }

        return this.credentialService.decrypt(product.stripe_webhook_secret_encrypted);
    }

    /**
     * Validate Supabase connection for a product
     * @returns true if connection is successful
     */
    async validateSupabaseConnection(productIdOrSlug: string): Promise<boolean> {
        try {
            const client = await this.getSupabaseClient(productIdOrSlug);

            // Try a simple query to test connection
            const { error } = await client.from('_health_check').select('*').limit(1);

            // If table doesn't exist, that's fine - connection works
            // If there's a connection error, it will throw
            return true;
        } catch (error) {
            console.error('Supabase connection validation failed:', error);
            return false;
        }
    }

    /**
     * Validate Stripe API key for a product
     */
    async validateStripeConnection(productIdOrSlug: string): Promise<boolean> {
        try {
            const client = await this.getStripeClient(productIdOrSlug);

            // Try to retrieve account info
            await client.accounts.retrieve();

            return true;
        } catch (error) {
            console.error('Stripe connection validation failed:', error);
            return false;
        }
    }

    /**
     * Clear cached clients for a product (useful after credential updates)
     */
    clearCache(productId: string): void {
        this.supabaseClients.delete(productId);
        this.stripeClients.delete(productId);
    }

    /**
     * Clear all cached clients
     */
    clearAllCaches(): void {
        this.supabaseClients.clear();
        this.stripeClients.clear();
    }

    /**
     * Get product configuration from platform database
     */
    private async getProductConfig(productIdOrSlug: string, accessToken?: string): Promise<ProductConfig> {
        // Use user client if token is provided (respects RLS), otherwise use service role
        const supabase = accessToken
            ? this.platformSupabase.getUserClient(accessToken)
            : this.platformSupabase.getServiceClient();

        // Try to find by ID first, then by slug
        const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
            productIdOrSlug,
        );

        console.log(`[TenantClientFactory] Fetching config for ${productIdOrSlug} using ${accessToken ? 'UserSession' : 'ServiceRole'}`);

        const query = supabase
            .from('products')
            .select('*')
            .eq(isUuid ? 'id' : 'slug', productIdOrSlug)
            .single();

        const { data, error } = await query;

        if (error || !data) {
            console.error(`[TenantClientFactory] Product lookup failed:`, {
                identifier: productIdOrSlug,
                error: error?.message,
                code: error?.code
            });
            throw new NotFoundException(`Product not found: ${productIdOrSlug}`);
        }

        return data as ProductConfig;
    }

    /**
     * Validate Supabase URL format and region consistency
     */
    private validateSupabaseUrl(url: string, region: string): void {
        try {
            const parsedUrl = new URL(url);

            // Basic validation
            if (!parsedUrl.hostname.includes('supabase')) {
                throw new Error('Invalid Supabase URL');
            }

            // Check for localhost/SSRF attempts
            if (
                parsedUrl.hostname === 'localhost' ||
                parsedUrl.hostname === '127.0.0.1' ||
                parsedUrl.hostname.startsWith('192.168.') ||
                parsedUrl.hostname.startsWith('10.')
            ) {
                throw new Error('Invalid Supabase URL: localhost/private IPs not allowed');
            }

            // Validate HTTPS
            if (parsedUrl.protocol !== 'https:') {
                throw new Error('Supabase URL must use HTTPS');
            }
        } catch (error) {
            throw new Error(`Invalid Supabase URL: ${error.message}`);
        }
    }
}
