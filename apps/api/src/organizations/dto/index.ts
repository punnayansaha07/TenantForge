import { IsString, IsNotEmpty, IsEmail, IsEnum } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateOrganizationDto {
    @ApiProperty()
    @IsString()
    @IsNotEmpty()
    name: string;

    @ApiProperty()
    @IsString()
    @IsNotEmpty()
    slug: string;
}

export class InviteMemberDto {
    @ApiProperty()
    @IsEmail()
    email: string;

    @ApiProperty({ enum: ['admin', 'member', 'read_only'] })
    @IsEnum(['admin', 'member', 'read_only'])
    role: 'admin' | 'member' | 'read_only';
}
