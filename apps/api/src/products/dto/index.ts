import { IsString, IsNotEmpty, IsOptional, IsUrl, Matches, MinLength } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateProductDto {
    @ApiProperty({ example: 'My SaaS Product' })
    @IsString()
    @IsNotEmpty()
    name: string;

    @ApiProperty({ example: 'my-saas-product' })
    @IsString()
    @IsNotEmpty()
    @Matches(/^[a-z0-9-]+$/, {
        message: 'Slug must contain only lowercase letters, numbers, and hyphens',
    })
    slug: string;

    @ApiPropertyOptional({ example: 'A revolutionary SaaS platform' })
    @IsString()
    @IsOptional()
    description?: string;

    @ApiProperty({ example: 'https://your-project.supabase.co' })
    @IsUrl()
    @IsNotEmpty()
    supabase_url: string;

    @ApiProperty({ example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...' })
    @IsString()
    @IsNotEmpty()
    @MinLength(20)
    supabase_anon_key: string;

    @ApiProperty({ example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...' })
    @IsString()
    @IsNotEmpty()
    @MinLength(20)
    supabase_service_key: string;

    @ApiPropertyOptional({ example: 'us-east-1', default: 'us-east-1' })
    @IsString()
    @IsOptional()
    supabase_region?: string;

    @ApiPropertyOptional({ example: 'your-db-password' })
    @IsString()
    @IsOptional()
    supabase_db_password?: string;

    @ApiProperty({ example: 'sk_test_...' })
    @IsString()
    @IsNotEmpty()
    @Matches(/^sk_(test|live)_/, {
        message: 'Invalid Stripe secret key format',
    })
    stripe_secret_key: string;

    @ApiPropertyOptional({ example: 'whsec_...' })
    @IsString()
    @IsOptional()
    stripe_webhook_secret?: string;

    @ApiPropertyOptional({ example: 'pk_test_...' })
    @IsString()
    @IsOptional()
    stripe_publishable_key?: string;
}

export class UpdateProductDto {
    @ApiPropertyOptional()
    @IsString()
    @IsOptional()
    name?: string;

    @ApiPropertyOptional()
    @IsString()
    @IsOptional()
    description?: string;

    @ApiPropertyOptional()
    @IsString()
    @IsOptional()
    status?: 'active' | 'suspended' | 'deleted';
}

export class UpdateCredentialsDto {
    @ApiPropertyOptional()
    @IsUrl()
    @IsOptional()
    supabase_url?: string;

    @ApiPropertyOptional()
    @IsString()
    @IsOptional()
    @MinLength(20)
    supabase_anon_key?: string;

    @ApiPropertyOptional()
    @IsString()
    @IsOptional()
    @MinLength(20)
    supabase_service_key?: string;

    @ApiPropertyOptional()
    @IsString()
    @IsOptional()
    supabase_region?: string;

    @ApiPropertyOptional()
    @IsString()
    @IsOptional()
    supabase_db_password?: string;

    @ApiPropertyOptional()
    @IsString()
    @IsOptional()
    @Matches(/^sk_(test|live)_/, {
        message: 'Invalid Stripe secret key format',
    })
    stripe_secret_key?: string;

    @ApiPropertyOptional()
    @IsString()
    @IsOptional()
    stripe_webhook_secret?: string;

    @ApiPropertyOptional()
    @IsString()
    @IsOptional()
    stripe_publishable_key?: string;
}

export class CreatePricingDto {
    @ApiProperty({ example: 'pro' })
    @IsString()
    @IsNotEmpty()
    plan_name: string;

    @ApiProperty({ example: 'price_1234567890' })
    @IsString()
    @IsNotEmpty()
    stripe_price_id: string;

    @ApiProperty({ example: 'Pro Plan' })
    @IsString()
    @IsNotEmpty()
    display_name: string;

    @ApiPropertyOptional({ example: 'Best for growing teams' })
    @IsString()
    @IsOptional()
    description?: string;

    @ApiPropertyOptional({ example: 2999 })
    @IsOptional()
    price_amount?: number;

    @ApiPropertyOptional({ example: 'usd' })
    @IsString()
    @IsOptional()
    price_currency?: string;

    @ApiPropertyOptional({ example: 'month' })
    @IsString()
    @IsOptional()
    billing_interval?: 'month' | 'year';

    @ApiPropertyOptional({ example: ['Unlimited projects', '10 team members'] })
    @IsOptional()
    features?: string[];
}
