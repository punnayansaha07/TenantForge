import {
    Controller,
    Post,
    Get,
    Body,
    Param,
    UseGuards,
    Headers,
    RawBodyRequest,
    Req,
} from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation, ApiExcludeEndpoint } from '@nestjs/swagger';
import { AuthGuard } from '../common/guards/auth.guard';
import { AccessToken } from '../common/decorators/user.decorator';
import { BillingService } from './billing.service';
import { CreateCheckoutSessionDto } from './dto';

@ApiTags('billing')
@Controller('billing')
export class BillingController {
    constructor(private billingService: BillingService) { }

    @Post('checkout/:organizationId')
    @UseGuards(AuthGuard)
    @ApiBearerAuth()
    @ApiOperation({ summary: 'Create Stripe Checkout session' })
    async createCheckoutSession(
        @Param('organizationId') organizationId: string,
        @Body() dto: CreateCheckoutSessionDto,
        @AccessToken() accessToken: string,
    ) {
        return this.billingService.createCheckoutSession(
            organizationId,
            dto.priceId,
            accessToken,
        );
    }

    @Post('portal/:organizationId')
    @UseGuards(AuthGuard)
    @ApiBearerAuth()
    @ApiOperation({ summary: 'Create Stripe Customer Portal session' })
    async createPortalSession(
        @Param('organizationId') organizationId: string,
        @AccessToken() accessToken: string,
    ) {
        return this.billingService.createPortalSession(organizationId, accessToken);
    }

    @Post('product/:productId/checkout/:organizationId')
    @UseGuards(AuthGuard)
    @ApiBearerAuth()
    @ApiOperation({ summary: 'Create Stripe Checkout session for a product' })
    async createProductCheckoutSession(
        @Param('productId') productId: string,
        @Param('organizationId') organizationId: string,
        @Body() dto: CreateCheckoutSessionDto,
        @AccessToken() accessToken: string,
    ) {
        return this.billingService.createProductCheckoutSession(
            productId,
            organizationId,
            dto.priceId,
            accessToken,
        );
    }

    @Post('product/:productId/portal/:organizationId')
    @UseGuards(AuthGuard)
    @ApiBearerAuth()
    @ApiOperation({ summary: 'Create Stripe Customer Portal session for a product' })
    async createProductPortalSession(
        @Param('productId') productId: string,
        @Param('organizationId') organizationId: string,
        @AccessToken() accessToken: string,
    ) {
        return this.billingService.createProductPortalSession(
            productId,
            organizationId,
            accessToken,
        );
    }

    @Post('product/:productId/webhook')
    @ApiOperation({ summary: 'Handle Stripe webhooks for a product' })
    async handleProductWebhook(
        @Param('productId') productId: string,
        @Headers('stripe-signature') signature: string,
        @Req() req: RawBodyRequest<Request>,
    ) {
        if (!req.rawBody) {
            throw new Error('Request body is missing');
        }
        return this.billingService.handleProductWebhook(
            productId,
            signature,
            req.rawBody,
        );
    }

    @Post('webhook')
    @ApiOperation({ summary: 'Handle Platform Stripe webhooks' })
    async handleWebhook(
        @Headers('stripe-signature') signature: string,
        @Req() req: RawBodyRequest<Request>,
    ) {
        if (!req.rawBody) {
            throw new Error('Request body is missing');
        }
        return this.billingService.handleWebhook(signature, req.rawBody);
    }
}
