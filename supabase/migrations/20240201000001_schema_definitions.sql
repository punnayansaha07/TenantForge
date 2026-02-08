-- Migration: Schema Definitions for Custom Data Models
-- Allows founders to define custom tables and fields for their products

-- ============================================================================
-- SCHEMA TABLES
-- ============================================================================
-- Stores custom table definitions for each product
create table public.schema_tables (
  id uuid primary key default gen_random_uuid(),
  product_id uuid references public.products(id) on delete cascade not null,
  
  -- Table identity
  table_name text not null, -- e.g., 'tasks', 'customers'
  display_name text not null,
  description text,
  
  -- RLS configuration
  enable_rls boolean default true,
  tenant_isolation_field text default 'organization_id', -- Field used for tenant isolation
  
  -- Status
  status text check (status in ('draft', 'active', 'deprecated')) not null default 'draft',
  deployed_at timestamptz, -- When the table was created in product's Supabase
  
  -- Metadata
  created_at timestamptz default now(),
  updated_at timestamptz default now(),
  
  unique(product_id, table_name)
);

-- ============================================================================
-- SCHEMA FIELDS
-- ============================================================================
-- Stores field definitions for custom tables
create table public.schema_fields (
  id uuid primary key default gen_random_uuid(),
  schema_table_id uuid references public.schema_tables(id) on delete cascade not null,
  
  -- Field identity
  field_name text not null, -- e.g., 'title', 'due_date'
  display_name text not null,
  description text,
  
  -- Field type and constraints
  field_type text check (field_type in (
    'text', 'number', 'boolean', 'date', 'timestamp', 
    'uuid', 'json', 'email', 'url', 'relation'
  )) not null,
  
  -- Constraints
  is_required boolean default false,
  is_unique boolean default false,
  is_indexed boolean default false,
  default_value text,
  
  -- For relation type
  relation_table_id uuid references public.schema_tables(id),
  relation_type text check (relation_type in ('one_to_one', 'one_to_many', 'many_to_many')),
  relation_on_delete text check (relation_on_delete in ('cascade', 'set_null', 'restrict')) default 'cascade',
  
  -- Validation rules (stored as JSONB for flexibility)
  -- Examples: {"min": 0, "max": 100}, {"pattern": "^[A-Z]"}, {"enum": ["draft", "published"]}
  validation_rules jsonb default '{}'::jsonb,
  
  -- Field order in UI
  display_order integer default 0,
  
  -- Status
  deployed_at timestamptz,
  
  created_at timestamptz default now(),
  updated_at timestamptz default now(),
  
  unique(schema_table_id, field_name)
);

-- ============================================================================
-- SCHEMA MIGRATIONS
-- ============================================================================
-- Tracks migration history for each product's schema
create table public.schema_migrations (
  id uuid primary key default gen_random_uuid(),
  product_id uuid references public.products(id) on delete cascade not null,
  schema_table_id uuid references public.schema_tables(id) on delete set null,
  
  -- Migration details
  migration_name text not null,
  migration_sql text not null, -- The actual SQL that was executed
  
  -- Status
  status text check (status in ('pending', 'applied', 'failed', 'rolled_back')) not null default 'pending',
  
  -- Execution details
  applied_at timestamptz,
  rolled_back_at timestamptz,
  error_message text,
  
  -- Metadata
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz default now()
);

-- ============================================================================
-- SCHEMA INDEXES
-- ============================================================================
create index idx_schema_tables_product_id on public.schema_tables(product_id);
create index idx_schema_tables_status on public.schema_tables(status);

create index idx_schema_fields_table_id on public.schema_fields(schema_table_id);
create index idx_schema_fields_type on public.schema_fields(field_type);
create index idx_schema_fields_order on public.schema_fields(display_order);

create index idx_schema_migrations_product_id on public.schema_migrations(product_id);
create index idx_schema_migrations_status on public.schema_migrations(status);
create index idx_schema_migrations_table_id on public.schema_migrations(schema_table_id);

-- ============================================================================
-- UPDATED_AT TRIGGERS
-- ============================================================================
create trigger set_updated_at before update on public.schema_tables
  for each row execute function public.handle_updated_at();

create trigger set_updated_at before update on public.schema_fields
  for each row execute function public.handle_updated_at();

-- ============================================================================
-- HELPER FUNCTIONS
-- ============================================================================

-- Function to generate SQL for creating a table based on schema definition
create or replace function public.generate_table_creation_sql(p_schema_table_id uuid)
returns text as $$
declare
  v_table_name text;
  v_product_id uuid;
  v_sql text;
  v_field record;
  v_fields_sql text := '';
begin
  -- Get table info
  select table_name, product_id into v_table_name, v_product_id
  from public.schema_tables
  where id = p_schema_table_id;
  
  if v_table_name is null then
    raise exception 'Schema table not found';
  end if;
  
  -- Start building CREATE TABLE statement
  v_sql := format('create table public.%I (', v_table_name);
  v_sql := v_sql || E'\n  id uuid primary key default uuid_generate_v4(),';
  v_sql := v_sql || E'\n  organization_id uuid not null,'; -- Always include for tenant isolation
  
  -- Add custom fields
  for v_field in 
    select field_name, field_type, is_required, default_value, relation_table_id
    from public.schema_fields
    where schema_table_id = p_schema_table_id
    order by display_order
  loop
    v_sql := v_sql || E'\n  ' || quote_ident(v_field.field_name) || ' ';
    
    -- Map field type to PostgreSQL type
    case v_field.field_type
      when 'text' then v_sql := v_sql || 'text';
      when 'number' then v_sql := v_sql || 'numeric';
      when 'boolean' then v_sql := v_sql || 'boolean';
      when 'date' then v_sql := v_sql || 'date';
      when 'timestamp' then v_sql := v_sql || 'timestamptz';
      when 'uuid' then v_sql := v_sql || 'uuid';
      when 'json' then v_sql := v_sql || 'jsonb';
      when 'email' then v_sql := v_sql || 'text'; -- Add CHECK constraint separately
      when 'url' then v_sql := v_sql || 'text';
      when 'relation' then v_sql := v_sql || 'uuid'; -- Foreign key
    end case;
    
    -- Add constraints
    if v_field.is_required then
      v_sql := v_sql || ' not null';
    end if;
    
    if v_field.default_value is not null then
      v_sql := v_sql || ' default ' || v_field.default_value;
    end if;
    
    v_sql := v_sql || ',';
  end loop;
  
  -- Add timestamps
  v_sql := v_sql || E'\n  created_at timestamptz default now(),';
  v_sql := v_sql || E'\n  updated_at timestamptz default now()';
  v_sql := v_sql || E'\n);';
  
  return v_sql;
end;
$$ language plpgsql;
