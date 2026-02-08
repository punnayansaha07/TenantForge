import { IsString, IsNotEmpty } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateCheckoutSessionDto {
    @ApiProperty({ description: 'Stripe Price ID' })
    @IsString()
    @IsNotEmpty()
    priceId: string;
}
