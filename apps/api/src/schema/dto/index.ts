import { IsString, IsNotEmpty, IsOptional, IsBoolean, IsArray, IsEnum, IsInt, Min } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateSchemaTableDto {
    @ApiProperty({ example: 'tasks' })
    @IsString()
    @IsNotEmpty()
    table_name: string;

    @ApiProperty({ example: 'Tasks' })
    @IsString()
    @IsNotEmpty()
    display_name: string;

    @ApiPropertyOptional({ example: 'Manage your tasks' })
    @IsString()
    @IsOptional()
    description?: string;

    @ApiPropertyOptional({ default: true })
    @IsBoolean()
    @IsOptional()
    enable_rls?: boolean;

    @ApiPropertyOptional({ default: 'organization_id' })
    @IsString()
    @IsOptional()
    tenant_isolation_field?: string;
}

export class CreateSchemaFieldDto {
    @ApiProperty({ example: 'title' })
    @IsString()
    @IsNotEmpty()
    field_name: string;

    @ApiProperty({ example: 'Title' })
    @IsString()
    @IsNotEmpty()
    display_name: string;

    @ApiPropertyOptional({ example: 'Task title' })
    @IsString()
    @IsOptional()
    description?: string;

    @ApiProperty({
        example: 'text',
        enum: ['text', 'number', 'boolean', 'date', 'timestamp', 'uuid', 'json', 'email', 'url', 'relation']
    })
    @IsEnum(['text', 'number', 'boolean', 'date', 'timestamp', 'uuid', 'json', 'email', 'url', 'relation'])
    field_type: string;

    @ApiPropertyOptional({ default: false })
    @IsBoolean()
    @IsOptional()
    is_required?: boolean;

    @ApiPropertyOptional({ default: false })
    @IsBoolean()
    @IsOptional()
    is_unique?: boolean;

    @ApiPropertyOptional({ default: false })
    @IsBoolean()
    @IsOptional()
    is_indexed?: boolean;

    @ApiPropertyOptional()
    @IsString()
    @IsOptional()
    default_value?: string;

    @ApiPropertyOptional({ description: 'For relation fields' })
    @IsString()
    @IsOptional()
    relation_table_id?: string;

    @ApiPropertyOptional({ enum: ['one_to_one', 'one_to_many', 'many_to_many'] })
    @IsString()
    @IsOptional()
    relation_type?: string;

    @ApiPropertyOptional({ enum: ['cascade', 'set_null', 'restrict'] })
    @IsString()
    @IsOptional()
    relation_on_delete?: string;

    @ApiPropertyOptional({ example: { min: 0, max: 100 } })
    @IsOptional()
    validation_rules?: Record<string, any>;

    @ApiPropertyOptional({ default: 0 })
    @IsInt()
    @Min(0)
    @IsOptional()
    display_order?: number;
}

export class DeploySchemaDto {
    @ApiPropertyOptional({ default: false })
    @IsBoolean()
    @IsOptional()
    dry_run?: boolean;
}
