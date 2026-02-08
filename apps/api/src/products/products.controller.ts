import {
    Controller,
    Get,
    Post,
    Put,
    Delete,
    Body,
    Param,
    UseGuards,
    Ip,
    Headers,
} from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { AuthGuard } from '../common/guards/auth.guard';
import { CurrentUser, AccessToken } from '../common/decorators/user.decorator';
import { ProductsService } from './products.service';
import { CreateProductDto, UpdateProductDto, UpdateCredentialsDto, CreatePricingDto } from './dto';

@ApiTags('products')
@Controller('products')
@UseGuards(AuthGuard)
@ApiBearerAuth()
export class ProductsController {
    constructor(private productsService: ProductsService) { }

    @Get('organization/:organizationId')
    @ApiOperation({ summary: 'Get all products for an organization' })
    async getProducts(
        @Param('organizationId') organizationId: string,
        @AccessToken() accessToken: string,
    ) {
        return this.productsService.getProducts(organizationId, accessToken);
    }

    @Get(':id')
    @ApiOperation({ summary: 'Get product by ID' })
    async getProduct(
        @Param('id') id: string,
        @AccessToken() accessToken: string,
    ) {
        return this.productsService.getProduct(id, accessToken);
    }

    @Post('organization/:organizationId')
    @ApiOperation({ summary: 'Create a new product' })
    async createProduct(
        @Param('organizationId') organizationId: string,
        @Body() dto: CreateProductDto,
        @CurrentUser() user: any,
        @AccessToken() accessToken: string,
        @Ip() ip: string,
        @Headers('user-agent') userAgent: string,
    ) {
        return this.productsService.createProduct(
            organizationId,
            dto,
            user.id,
            accessToken,
            ip,
            userAgent,
        );
    }

    @Put(':id')
    @ApiOperation({ summary: 'Update a product' })
    async updateProduct(
        @Param('id') id: string,
        @Body() dto: UpdateProductDto,
        @CurrentUser() user: any,
        @AccessToken() accessToken: string,
    ) {
        return this.productsService.updateProduct(id, dto, user.id, accessToken);
    }

    @Put(':id/credentials')
    @ApiOperation({ summary: 'Update product credentials' })
    async updateCredentials(
        @Param('id') id: string,
        @Body() dto: UpdateCredentialsDto,
        @CurrentUser() user: any,
        @AccessToken() accessToken: string,
        @Ip() ip: string,
        @Headers('user-agent') userAgent: string,
    ) {
        return this.productsService.updateCredentials(id, dto, user.id, accessToken, ip, userAgent);
    }

    @Post(':id/validate-credentials')
    @ApiOperation({ summary: 'Validate product credentials' })
    async validateCredentials(
        @Param('id') id: string,
        @CurrentUser() user: any,
        @AccessToken() accessToken: string,
        @Ip() ip: string,
        @Headers('user-agent') userAgent: string,
    ) {
        return this.productsService.validateCredentials(id, user.id, accessToken, ip, userAgent);
    }

    @Delete(':id')
    @ApiOperation({ summary: 'Delete a product' })
    async deleteProduct(
        @Param('id') id: string,
        @AccessToken() accessToken: string,
    ) {
        return this.productsService.deleteProduct(id, accessToken);
    }

    // Pricing endpoints
    @Get(':id/pricing')
    @ApiOperation({ summary: 'Get pricing plans for a product' })
    async getPricing(
        @Param('id') id: string,
        @AccessToken() accessToken: string,
    ) {
        return this.productsService.getPricing(id, accessToken);
    }

    @Post(':id/pricing')
    @ApiOperation({ summary: 'Create a pricing plan' })
    async createPricing(
        @Param('id') id: string,
        @Body() dto: CreatePricingDto,
        @AccessToken() accessToken: string,
    ) {
        return this.productsService.createPricing(id, dto, accessToken);
    }
}
