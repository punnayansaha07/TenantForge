import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Stripe from 'stripe';
import { SupabaseService } from '../common/supabase.service';
import { TenantClientFactory } from '../common/tenant-client.factory';
import { CredentialService } from '../common/credential.service';

/**
 * Billing service that supports:
 * 1. Product-level billing (using founder's Stripe via TenantClientFactory)
 * 2. Platform-level billing (using platform's Stripe - kept for backward compatibility)
 */
@Injectable()
export class BillingService {
    private platformStripe: Stripe | null = null;

    constructor(
        private configService: ConfigService,
        private supabaseService: SupabaseService,
        private tenantClientFactory: TenantClientFactory,
        private credentialService: CredentialService,
    ) {
        // Initialize platform Stripe (optional - for backward compatibility)
        const stripeSecretKey = this.configService.get<string>('STRIPE_SECRET_KEY');
        if (stripeSecretKey) {
            this.platformStripe = new Stripe(stripeSecretKey, {
                apiVersion: '2023-10-16',
            });
        }
    }

    // =========================================================================
    // PRODUCT-LEVEL BILLING (uses founder's Stripe)
    // =========================================================================

    /**
     * Create checkout session for a product's customer
     * Uses the product's Stripe credentials
     */
    async createProductCheckoutSession(
        productId: string,
        organizationId: string,
        priceId: string,
        accessToken: string,
    ) {
        const stripe = await this.tenantClientFactory.getStripeClient(productId);
        const supabase = await this.tenantClientFactory.getSupabaseClient(productId, accessToken);

        // Get organization and subscription from product's database
        const { data: org, error: orgError } = await supabase
            .from('organizations')
            .select('*, subscriptions(*)')
            .eq('id', organizationId)
            .single();

        if (orgError) throw new NotFoundException('Organization not found');

        let customerId = org.subscriptions?.stripe_customer_id;

        // Create Stripe customer if doesn't exist
        if (!customerId) {
            const customer = await stripe.customers.create({
                metadata: {
                    organization_id: organizationId,
                    product_id: productId,
                },
            });
            customerId = customer.id;

            await supabase
                .from('subscriptions')
                .update({ stripe_customer_id: customerId })
                .eq('organization_id', organizationId);
        }

        // Get product info for redirect URLs
        const platformSupabase = this.supabaseService.getServiceClient();
        const { data: product } = await platformSupabase
            .from('products')
            .select('slug')
            .eq('id', productId)
            .single();

        const frontendUrl = this.configService.get('FRONTEND_URL');

        const session = await stripe.checkout.sessions.create({
            customer: customerId,
            mode: 'subscription',
            payment_method_types: ['card'],
            line_items: [{ price: priceId, quantity: 1 }],
            success_url: `${frontendUrl}/product/${product?.slug}/dashboard/${organizationId}/billing?success=true`,
            cancel_url: `${frontendUrl}/product/${product?.slug}/dashboard/${organizationId}/billing?canceled=true`,
            metadata: {
                organization_id: organizationId,
                product_id: productId,
            },
        });

        return { url: session.url };
    }

    /**
     * Create customer portal session for a product's customer
     */
    async createProductPortalSession(
        productId: string,
        organizationId: string,
        accessToken: string,
    ) {
        const stripe = await this.tenantClientFactory.getStripeClient(productId);
        const supabase = await this.tenantClientFactory.getSupabaseClient(productId, accessToken);

        const { data: subscription } = await supabase
            .from('subscriptions')
            .select('stripe_customer_id')
            .eq('organization_id', organizationId)
            .single();

        if (!subscription?.stripe_customer_id) {
            throw new NotFoundException('No active subscription found');
        }

        const platformSupabase = this.supabaseService.getServiceClient();
        const { data: product } = await platformSupabase
            .from('products')
            .select('slug')
            .eq('id', productId)
            .single();

        const frontendUrl = this.configService.get('FRONTEND_URL');

        const session = await stripe.billingPortal.sessions.create({
            customer: subscription.stripe_customer_id,
            return_url: `${frontendUrl}/product/${product?.slug}/dashboard/${organizationId}/billing`,
        });

        return { url: session.url };
    }

    /**
     * Handle webhook from a product's Stripe
     */
    async handleProductWebhook(
        productId: string,
        signature: string,
        rawBody: Buffer,
    ) {
        const webhookSecret = await this.tenantClientFactory.getStripeWebhookSecret(productId);
        const stripe = await this.tenantClientFactory.getStripeClient(productId);

        let event: Stripe.Event;

        try {
            event = stripe.webhooks.constructEvent(rawBody, signature, webhookSecret);
        } catch (err) {
            throw new BadRequestException(`Webhook signature verification failed: ${err.message}`);
        }

        // Get product's Supabase service client for database updates
        const supabase = await this.tenantClientFactory.getSupabaseClient(productId);

        await this.processStripeEvent(event, stripe, supabase, productId);

        return { received: true };
    }

    // =========================================================================
    // PLATFORM-LEVEL BILLING (backward compatibility)
    // =========================================================================

    /**
     * @deprecated Use createProductCheckoutSession for product-level billing
     */
    async createCheckoutSession(
        organizationId: string,
        priceId: string,
        accessToken: string,
    ) {
        if (!this.platformStripe) {
            throw new BadRequestException('Platform Stripe is not configured');
        }

        const supabase = this.supabaseService.getUserClient(accessToken);

        const { data: org, error: orgError } = await supabase
            .from('organizations')
            .select('*, subscriptions(*)')
            .eq('id', organizationId)
            .single();

        if (orgError) throw new NotFoundException('Organization not found');

        let customerId = org.subscriptions?.stripe_customer_id;

        if (!customerId) {
            const customer = await this.platformStripe.customers.create({
                metadata: { organization_id: organizationId },
            });
            customerId = customer.id;

            await supabase
                .from('subscriptions')
                .update({ stripe_customer_id: customerId })
                .eq('organization_id', organizationId);
        }

        const session = await this.platformStripe.checkout.sessions.create({
            customer: customerId,
            mode: 'subscription',
            payment_method_types: ['card'],
            line_items: [{ price: priceId, quantity: 1 }],
            success_url: `${this.configService.get('FRONTEND_URL')}/dashboard/${organizationId}/billing?success=true`,
            cancel_url: `${this.configService.get('FRONTEND_URL')}/dashboard/${organizationId}/billing?canceled=true`,
            metadata: { organization_id: organizationId },
        });

        return { url: session.url };
    }

    /**
     * @deprecated Use createProductPortalSession for product-level billing
     */
    async createPortalSession(organizationId: string, accessToken: string) {
        if (!this.platformStripe) {
            throw new BadRequestException('Platform Stripe is not configured');
        }

        const supabase = this.supabaseService.getUserClient(accessToken);

        const { data: subscription } = await supabase
            .from('subscriptions')
            .select('stripe_customer_id')
            .eq('organization_id', organizationId)
            .single();

        if (!subscription?.stripe_customer_id) {
            throw new NotFoundException('No active subscription found');
        }

        const session = await this.platformStripe.billingPortal.sessions.create({
            customer: subscription.stripe_customer_id,
            return_url: `${this.configService.get('FRONTEND_URL')}/dashboard/${organizationId}/billing`,
        });

        return { url: session.url };
    }

    /**
     * @deprecated Use handleProductWebhook for product-level webhooks
     */
    async handleWebhook(signature: string, rawBody: Buffer) {
        if (!this.platformStripe) {
            throw new BadRequestException('Platform Stripe is not configured');
        }

        const webhookSecret = this.configService.get<string>('STRIPE_WEBHOOK_SECRET');
        if (!webhookSecret) {
            throw new BadRequestException('STRIPE_WEBHOOK_SECRET is not configured');
        }

        let event: Stripe.Event;

        try {
            event = this.platformStripe.webhooks.constructEvent(rawBody, signature, webhookSecret);
        } catch (err) {
            throw new BadRequestException(`Webhook signature verification failed: ${err.message}`);
        }

        const supabase = this.supabaseService.getServiceClient();
        await this.processStripeEvent(event, this.platformStripe, supabase);

        return { received: true };
    }

    // =========================================================================
    // SHARED HELPERS
    // =========================================================================

    private async processStripeEvent(
        event: Stripe.Event,
        stripe: Stripe,
        supabase: any,
        productId?: string,
    ) {
        switch (event.type) {
            case 'checkout.session.completed': {
                const session = event.data.object as Stripe.Checkout.Session;

                if (!session.metadata?.organization_id) {
                    throw new BadRequestException('Session metadata missing organization_id');
                }

                const organizationId = session.metadata.organization_id;

                if (session.mode === 'subscription') {
                    const subscription = await stripe.subscriptions.retrieve(
                        session.subscription as string,
                    );

                    await supabase
                        .from('subscriptions')
                        .update({
                            stripe_subscription_id: subscription.id,
                            stripe_customer_id: subscription.customer as string,
                            status: 'active',
                            plan: await this.getPlanFromPriceId(subscription.items.data[0].price.id, productId),
                            current_period_start: new Date(subscription.current_period_start * 1000).toISOString(),
                            current_period_end: new Date(subscription.current_period_end * 1000).toISOString(),
                        })
                        .eq('organization_id', organizationId);
                }
                break;
            }

            case 'customer.subscription.updated': {
                const subscription = event.data.object as Stripe.Subscription;

                await supabase
                    .from('subscriptions')
                    .update({
                        status: subscription.status,
                        plan: await this.getPlanFromPriceId(subscription.items.data[0].price.id, productId),
                        current_period_start: new Date(subscription.current_period_start * 1000).toISOString(),
                        current_period_end: new Date(subscription.current_period_end * 1000).toISOString(),
                        cancel_at_period_end: subscription.cancel_at_period_end,
                    })
                    .eq('stripe_subscription_id', subscription.id);
                break;
            }

            case 'customer.subscription.deleted': {
                const subscription = event.data.object as Stripe.Subscription;

                await supabase
                    .from('subscriptions')
                    .update({
                        status: 'canceled',
                        plan: 'free',
                    })
                    .eq('stripe_subscription_id', subscription.id);
                break;
            }
        }
    }

    private async getPlanFromPriceId(priceId: string, productId?: string): Promise<string> {
        if (productId) {
            // Look up plan from product_pricing table
            const platformSupabase = this.supabaseService.getServiceClient();
            const { data: pricing } = await platformSupabase
                .from('product_pricing')
                .select('plan_name')
                .eq('product_id', productId)
                .eq('stripe_price_id', priceId)
                .single();

            return pricing?.plan_name || 'free';
        }

        // Platform-level pricing (backward compatibility)
        const proPriceId = this.configService.get<string>('STRIPE_PRICE_ID_PRO');
        const enterprisePriceId = this.configService.get<string>('STRIPE_PRICE_ID_ENTERPRISE');

        if (priceId === proPriceId) return 'pro';
        if (priceId === enterprisePriceId) return 'enterprise';
        return 'free';
    }
}
