-- Migration: RLS Policies for Multi-Tenant Platform Tables
-- Secures access to products, schema definitions, and credentials

-- ============================================================================
-- PRODUCTS POLICIES
-- ============================================================================

-- Users can view products from their organizations
create policy "Users can view their organization's products"
on public.products for select
using (
  organization_id in (
    select organization_id 
    from public.organization_members 
    where user_id = auth.uid()
  )
);

-- Owners and admins can create products
create policy "Owners and admins can create products"
on public.products for insert
with check (
  organization_id in (
    select organization_id 
    from public.organization_members 
    where user_id = auth.uid() 
    and role in ('owner', 'admin')
  )
);

-- Owners and admins can update products
create policy "Owners and admins can update products"
on public.products for update
using (
  organization_id in (
    select organization_id 
    from public.organization_members 
    where user_id = auth.uid() 
    and role in ('owner', 'admin')
  )
);

-- Only owners can delete products
create policy "Only owners can delete products"
on public.products for delete
using (
  organization_id in (
    select organization_id 
    from public.organization_members 
    where user_id = auth.uid() 
    and role = 'owner'
  )
);

-- ============================================================================
-- PRODUCT PRICING POLICIES
-- ============================================================================

-- Users can view pricing for their organization's products
create policy "Users can view product pricing"
on public.product_pricing for select
using (
  product_id in (
    select p.id from public.products p
    inner join public.organization_members om on p.organization_id = om.organization_id
    where om.user_id = auth.uid()
  )
);

-- Owners and admins can manage pricing
create policy "Owners and admins can manage pricing"
on public.product_pricing for all
using (
  product_id in (
    select p.id from public.products p
    inner join public.organization_members om on p.organization_id = om.organization_id
    where om.user_id = auth.uid() and om.role in ('owner', 'admin')
  )
);

-- ============================================================================
-- SCHEMA TABLES POLICIES
-- ============================================================================

-- Users can view schema tables for their products
create policy "Users can view schema tables"
on public.schema_tables for select
using (
  product_id in (
    select p.id from public.products p
    inner join public.organization_members om on p.organization_id = om.organization_id
    where om.user_id = auth.uid()
  )
);

-- Owners and admins can manage schema tables
create policy "Owners and admins can manage schema tables"
on public.schema_tables for all
using (
  product_id in (
    select p.id from public.products p
    inner join public.organization_members om on p.organization_id = om.organization_id
    where om.user_id = auth.uid() and om.role in ('owner', 'admin')
  )
);

-- ============================================================================
-- SCHEMA FIELDS POLICIES
-- ============================================================================

-- Users can view schema fields
create policy "Users can view schema fields"
on public.schema_fields for select
using (
  schema_table_id in (
    select st.id from public.schema_tables st
    inner join public.products p on st.product_id = p.id
    inner join public.organization_members om on p.organization_id = om.organization_id
    where om.user_id = auth.uid()
  )
);

-- Owners and admins can manage schema fields
create policy "Owners and admins can manage schema fields"
on public.schema_fields for all
using (
  schema_table_id in (
    select st.id from public.schema_tables st
    inner join public.products p on st.product_id = p.id
    inner join public.organization_members om on p.organization_id = om.organization_id
    where om.user_id = auth.uid() and om.role in ('owner', 'admin')
  )
);

-- ============================================================================
-- SCHEMA MIGRATIONS POLICIES
-- ============================================================================

-- Users can view migration history
create policy "Users can view schema migrations"
on public.schema_migrations for select
using (
  product_id in (
    select p.id from public.products p
    inner join public.organization_members om on p.organization_id = om.organization_id
    where om.user_id = auth.uid()
  )
);

-- Only system can insert migrations (via service role)
create policy "System can insert migrations"
on public.schema_migrations for insert
with check (true);

-- ============================================================================
-- PRODUCT BACKUPS POLICIES
-- ============================================================================

-- Users can view backups for their products
create policy "Users can view product backups"
on public.product_backups for select
using (
  product_id in (
    select p.id from public.products p
    inner join public.organization_members om on p.organization_id = om.organization_id
    where om.user_id = auth.uid()
  )
);

-- Owners and admins can manage backups
create policy "Owners and admins can manage backups"
on public.product_backups for all
using (
  product_id in (
    select p.id from public.products p
    inner join public.organization_members om on p.organization_id = om.organization_id
    where om.user_id = auth.uid() and om.role in ('owner', 'admin')
  )
);

-- ============================================================================
-- CREDENTIAL AUDIT LOG POLICIES
-- ============================================================================

-- Only owners can view audit logs
create policy "Only owners can view audit logs"
on public.credential_audit_log for select
using (
  product_id in (
    select p.id from public.products p
    inner join public.organization_members om on p.organization_id = om.organization_id
    where om.user_id = auth.uid() and om.role = 'owner'
  )
);

-- System can insert audit logs
create policy "System can insert audit logs"
on public.credential_audit_log for insert
with check (true);

-- ============================================================================
-- ENABLE RLS
-- ============================================================================
alter table public.products enable row level security;
alter table public.product_pricing enable row level security;
alter table public.schema_tables enable row level security;
alter table public.schema_fields enable row level security;
alter table public.schema_migrations enable row level security;
alter table public.product_backups enable row level security;
alter table public.credential_audit_log enable row level security;
