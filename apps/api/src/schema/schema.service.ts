import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { SupabaseService } from '../common/supabase.service';
import { TenantClientFactory } from '../common/tenant-client.factory';
import { CreateSchemaTableDto, CreateSchemaFieldDto } from './dto';

@Injectable()
export class SchemaService {
    constructor(
        private supabaseService: SupabaseService,
        private tenantClientFactory: TenantClientFactory,
    ) { }

    async createTable(
        productId: string,
        dto: CreateSchemaTableDto,
        accessToken: string,
    ) {
        const supabase = this.supabaseService.getUserClient(accessToken);

        // Validate table name (must be valid PostgreSQL identifier)
        this.validateTableName(dto.table_name);

        const { data: table, error } = await supabase
            .from('schema_tables')
            .insert({
                product_id: productId,
                table_name: dto.table_name,
                display_name: dto.display_name,
                description: dto.description,
                enable_rls: dto.enable_rls ?? true,
                tenant_isolation_field: dto.tenant_isolation_field || 'organization_id',
                status: 'draft',
            })
            .select()
            .single();

        if (error) {
            throw new BadRequestException(`Failed to create table: ${error.message}`);
        }

        return table;
    }

    async getTables(productId: string, accessToken: string) {
        const supabase = this.supabaseService.getUserClient(accessToken);

        const { data: tables, error } = await supabase
            .from('schema_tables')
            .select('*, schema_fields!schema_table_id(*)')
            .eq('product_id', productId)
            .order('created_at', { ascending: false });

        if (error) {
            throw new BadRequestException(`Failed to fetch tables: ${error.message}`);
        }

        return tables;
    }

    async getTable(tableId: string, accessToken: string) {
        const supabase = this.supabaseService.getUserClient(accessToken);

        const { data: table, error } = await supabase
            .from('schema_tables')
            .select('*, schema_fields!schema_table_id(*)')
            .eq('id', tableId)
            .single();

        if (error || !table) {
            throw new NotFoundException('Table not found');
        }

        return table;
    }

    async addField(
        tableId: string,
        dto: CreateSchemaFieldDto,
        accessToken: string,
    ) {
        const supabase = this.supabaseService.getUserClient(accessToken);

        // Validate field name
        this.validateFieldName(dto.field_name);

        // Validate relation if field type is relation
        if (dto.field_type === 'relation' && !dto.relation_table_id) {
            throw new BadRequestException('relation_table_id is required for relation fields');
        }

        const { data: field, error } = await supabase
            .from('schema_fields')
            .insert({
                schema_table_id: tableId,
                field_name: dto.field_name,
                display_name: dto.display_name,
                description: dto.description,
                field_type: dto.field_type,
                is_required: dto.is_required ?? false,
                is_unique: dto.is_unique ?? false,
                is_indexed: dto.is_indexed ?? false,
                default_value: dto.default_value,
                relation_table_id: dto.relation_table_id,
                relation_type: dto.relation_type,
                relation_on_delete: dto.relation_on_delete || 'cascade',
                validation_rules: dto.validation_rules || {},
                display_order: dto.display_order ?? 0,
            })
            .select()
            .single();

        if (error) {
            throw new BadRequestException(`Failed to add field: ${error.message}`);
        }

        return field;
    }

    async getFields(tableId: string, accessToken: string) {
        const supabase = this.supabaseService.getUserClient(accessToken);

        const { data: fields, error } = await supabase
            .from('schema_fields')
            .select('*')
            .eq('schema_table_id', tableId)
            .order('display_order', { ascending: true });

        if (error) {
            throw new BadRequestException(`Failed to fetch fields: ${error.message}`);
        }

        return fields;
    }

    async deleteField(fieldId: string, accessToken: string) {
        const supabase = this.supabaseService.getUserClient(accessToken);

        const { error } = await supabase
            .from('schema_fields')
            .delete()
            .eq('id', fieldId);

        if (error) {
            throw new BadRequestException(`Failed to delete field: ${error.message}`);
        }

        return { success: true };
    }

    async generateMigration(tableId: string, accessToken: string) {
        const supabase = this.supabaseService.getUserClient(accessToken);

        // Get table and fields
        const { data: table } = await supabase
            .from('schema_tables')
            .select('*, schema_fields!schema_table_id(*)')
            .eq('id', tableId)
            .single();

        if (!table) {
            throw new NotFoundException('Table not found');
        }

        // Generate SQL
        const sql = this.generateTableSQL(table);

        return {
            table_name: table.table_name,
            sql,
            preview: true,
        };
    }

    async deployAll(
        productId: string,
        userId: string,
        accessToken: string,
    ) {
        console.log(`[SchemaService] deployAll for product: ${productId}`);
        const userSupabase = this.supabaseService.getUserClient(accessToken);
        const adminSupabase = this.supabaseService.getServiceClient();

        // 1. Security Check: Can the user even see this product?
        // This validates organization membership through RLS
        const { data: product, error: productError } = await userSupabase
            .from('products')
            .select('id')
            .eq('id', productId)
            .single();

        if (productError || !product) {
            console.error(`[SchemaService] Permission check failed for product ${productId}:`, productError);
            throw new BadRequestException('You do not have permission to deploy schema for this product');
        }

        // 2. Fetch all tables and their fields using user client (matches frontend logic)
        console.log(`[SchemaService] Fetching tables for product ${productId}...`);
        const { data: tables, error: tablesError } = await userSupabase
            .from('schema_tables')
            .select('*, schema_fields!schema_table_id(*)')
            .eq('product_id', productId);

        if (tablesError) {
            console.error(`[SchemaService] Fetch tables failed:`, tablesError);
            throw new BadRequestException(`Database error fetching tables: ${tablesError.message}`);
        }

        if (!tables || tables.length === 0) {
            console.warn(`[SchemaService] No tables found for product ${productId}. tables is:`, tables);
            throw new BadRequestException(`No tables found for product ${productId}. Found 0 tables in total for this product.`);
        }

        console.log(`[SchemaService] Found ${tables.length} tables to deploy.`);

        // 3. Get current schema from Product DB to perform DIFF
        console.log(`[SchemaService] Getting Product Client for ${productId}`);
        const productSupabase = await this.tenantClientFactory.getSupabaseClient(productId, accessToken, true);

        let incrementalSql = `-- Incremental Deployment for product ${productId}\n`;
        incrementalSql += `create extension if not exists "pgcrypto";\n\n`;

        try {
            // Fetch current schema state using exec_sql (translator)
            const { data: currentSchema, error: schemaError } = await productSupabase.rpc('exec_sql_query', {
                query_text: `
                    select table_name, column_name, data_type, is_nullable, column_default
                    from information_schema.columns 
                    where table_schema = 'public'
                `
            });

            if (schemaError) {
                if (schemaError.message.includes('not found') || schemaError.code === 'PGRST202') {
                    console.warn(`[SchemaService] exec_sql_query missing. Running full bootstrap SQL first.`);
                    // Fallback to full deployment if bootstrap is missing, but with 'if not exists'
                    for (const table of tables) {
                        incrementalSql += this.generateTableSQL(table) + '\n';
                    }
                } else {
                    throw new Error(`Failed to fetch current schema: ${schemaError.message}`);
                }
            } else {
                console.log(`[SchemaService] Performing diff against ${currentSchema?.length || 0} existing columns.`);
                for (const table of tables) {
                    incrementalSql += this.generateIncrementalSQL(table, currentSchema || []) + '\n';
                }
            }

            // 4. Execute incremental SQL
            console.log(`[SchemaService] Executing Incremental SQL on Product DB...`);
            const { error: execError } = await productSupabase.rpc('exec_sql', { sql_query: incrementalSql });

            if (execError) {
                throw new Error(execError.message);
            }

            // 5. Update all tables status using Admin Client
            const tableIds = tables.map(t => t.id);
            await adminSupabase
                .from('schema_tables')
                .update({
                    status: 'active',
                    deployed_at: new Date().toISOString(),
                })
                .in('id', tableIds);

            return {
                success: true,
                count: tables.length,
                sql: incrementalSql,
            };
        } catch (error) {
            // Log failed migration
            await adminSupabase.from('schema_migrations').insert({
                product_id: productId,
                migration_name: `bulk_deploy_failed_${new Date().toISOString()}`,
                migration_sql: incrementalSql,
                status: 'failed',
                error_message: error.message,
                created_by: userId,
            });

            throw new BadRequestException(`Failed to deploy schema: ${error.message}`);
        }
    }

    async deploySchema(
        tableId: string,
        productId: string,
        userId: string,
        accessToken: string,
    ) {
        // Reuse deployAll logic but filtered for one table, or just call deployAll
        // For simplicity, we'll just handle the single table here but it's identical logic
        return this.deployAll(productId, userId, accessToken);
    }

    // Help methods
    private generateIncrementalSQL(table: any, currentSchema: any[]): string {
        const tableName = table.table_name;
        const targetFields = table.schema_fields || [];
        const existingColumns = currentSchema.filter(c => c.table_name === tableName);

        let sql = `-- Incremental update for table: ${tableName}\n`;

        if (existingColumns.length === 0) {
            // Table doesn't exist, generate full CREATE TABLE
            return this.generateTableSQL(table);
        }

        // Table exists, generate ALTER TABLE statements
        for (const field of targetFields) {
            const existing = existingColumns.find(c => c.column_name === field.field_name);

            if (!existing) {
                // Column missing, ADD it
                sql += `alter table public.${this.quoteIdentifier(tableName)} add column if not exists ${this.quoteIdentifier(field.field_name)} ${this.mapFieldType(field)}`;
                if (field.is_required) sql += ' not null';
                if (field.default_value) sql += ` default ${field.default_value}`;
                sql += ';\n';
            } else {
                // Column exists, maybe check for type change or nullability change in future
                // For now, we skip to avoid breaking production data
            }

            // Add/Update indexes for this field
            if (field.is_indexed) {
                sql += `create index if not exists idx_${tableName}_${field.field_name} on public.${this.quoteIdentifier(tableName)}(${this.quoteIdentifier(field.field_name)});\n`;
            }
        }

        // Force RLS refresh
        if (table.enable_rls) {
            sql += `alter table public.${this.quoteIdentifier(tableName)} enable row level security;\n`;
            sql += this.generateRLSPolicies(table);
        }

        return sql;
    }

    private generateTableSQL(table: any): string {
        let sql = `-- Create table: ${table.table_name}\n`;
        sql += `create table if not exists public.${this.quoteIdentifier(table.table_name)} (\n`;
        sql += `  id uuid primary key default gen_random_uuid(),\n`;
        sql += `  ${table.tenant_isolation_field} uuid not null,\n`;

        // Add custom fields
        const fields = table.schema_fields || [];
        for (const field of fields) {
            sql += `  ${this.quoteIdentifier(field.field_name)} ${this.mapFieldType(field)}`;

            if (field.is_required) sql += ' not null';
            if (field.default_value) sql += ` default ${field.default_value}`;

            sql += ',\n';
        }

        // Add timestamps
        sql += `  created_at timestamptz default now(),\n`;
        sql += `  updated_at timestamptz default now()\n`;
        sql += `);\n\n`;

        // Add indexes
        for (const field of fields) {
            if (field.is_indexed) {
                sql += `create index idx_${table.table_name}_${field.field_name} on public.${this.quoteIdentifier(table.table_name)}(${this.quoteIdentifier(field.field_name)});\n`;
            }
            if (field.is_unique) {
                sql += `create unique index unique_${table.table_name}_${field.field_name} on public.${this.quoteIdentifier(table.table_name)}(${this.quoteIdentifier(field.field_name)});\n`;
            }
        }

        // Add RLS if enabled
        if (table.enable_rls) {
            sql += `\n-- Enable RLS\n`;
            sql += `alter table public.${this.quoteIdentifier(table.table_name)} enable row level security;\n\n`;
            sql += this.generateRLSPolicies(table);
        }

        return sql;
    }

    private mapFieldType(field: any): string {
        const typeMap: Record<string, string> = {
            text: 'text',
            number: 'numeric',
            boolean: 'boolean',
            date: 'date',
            timestamp: 'timestamptz',
            uuid: 'uuid',
            json: 'jsonb',
            email: 'text',
            url: 'text',
            relation: 'uuid',
        };

        return typeMap[field.field_type] || 'text';
    }

    private generateRLSPolicies(table: any): string {
        const tableName = table.table_name;
        const isolationField = table.tenant_isolation_field;

        return `-- RLS Policies for ${tableName} using security helper functions
create policy "Users can view their organization's ${tableName}"
on public.${this.quoteIdentifier(tableName)} for select
using (is_org_member(${isolationField}));

create policy "Members can create ${tableName}"
on public.${this.quoteIdentifier(tableName)} for insert
with check (has_org_role(${isolationField}, array['owner', 'admin', 'member']));

create policy "Members can update ${tableName}"
on public.${this.quoteIdentifier(tableName)} for update
using (is_org_member(${isolationField}))
with check (has_org_role(${isolationField}, array['owner', 'admin', 'member']));

create policy "Admins can delete ${tableName}"
on public.${this.quoteIdentifier(tableName)} for delete
using (has_org_role(${isolationField}, array['owner', 'admin']));
`;
    }

    private validateTableName(name: string): void {
        if (!/^[a-z][a-z0-9_]*$/.test(name)) {
            throw new BadRequestException(
                'Table name must start with a letter and contain only lowercase letters, numbers, and underscores',
            );
        }

        // Reserved PostgreSQL keywords
        const reserved = ['user', 'table', 'select', 'insert', 'update', 'delete', 'from', 'where'];
        if (reserved.includes(name.toLowerCase())) {
            throw new BadRequestException(`Table name "${name}" is a reserved keyword`);
        }
    }

    private validateFieldName(name: string): void {
        if (!/^[a-z][a-z0-9_]*$/.test(name)) {
            throw new BadRequestException(
                'Field name must start with a letter and contain only lowercase letters, numbers, and underscores',
            );
        }
    }

    private quoteIdentifier(identifier: string): string {
        return `"${identifier.replace(/"/g, '""')}"`;
    }
}
