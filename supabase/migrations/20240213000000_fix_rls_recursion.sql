-- Migration: Fix RLS Recursion
-- This migration introduces security definer functions to break recursive RLS loops
-- and updates existing policies to use these functions.

-- 1. Helper Function to check organization membership safely
-- Security Definer allows it to bypass RLS internally
create or replace function public.is_org_member(org_id uuid)
returns boolean as $$
begin
  return exists (
    select 1 from public.organization_members
    where organization_id = org_id 
    and user_id = auth.uid()
  );
end;
$$ language plpgsql security definer set search_path = public;

-- 2. Helper Function to check for specific roles safely
create or replace function public.has_org_role(org_id uuid, target_roles text[])
returns boolean as $$
begin
  return exists (
    select 1 from public.organization_members
    where organization_id = org_id 
    and user_id = auth.uid()
    and role = any(target_roles)
  );
end;
$$ language plpgsql security definer set search_path = public;

-- 3. Helper to get org_id from product_id
create or replace function public.product_id_to_org_id(pid uuid)
returns uuid as $$
declare
  oid uuid;
begin
  select organization_id into oid from public.products where id = pid;
  return oid;
end;
$$ language plpgsql security definer set search_path = public;

-- ============================================================================
-- RECREATE ORGANIZATION_MEMBERS POLICIES (Breaking the loop)
-- ============================================================================
drop policy if exists "Users can view members of their organizations" on public.organization_members;
create policy "Users can view members of their organizations"
on public.organization_members for select
using (
  user_id = auth.uid() -- Can always see your own membership
  or is_org_member(organization_id) -- Use helper to see others
);

drop policy if exists "Owners and admins can add members" on public.organization_members;
create policy "Owners and admins can add members"
on public.organization_members for insert
with check (has_org_role(organization_id, array['owner', 'admin']));

drop policy if exists "Owners and admins can update member roles" on public.organization_members;
create policy "Owners and admins can update member roles"
on public.organization_members for update
using (has_org_role(organization_id, array['owner', 'admin']))
with check (role != 'owner' or user_id = auth.uid());

drop policy if exists "Owners and admins can remove members" on public.organization_members;
create policy "Owners and admins can remove members"
on public.organization_members for delete
using (user_id = auth.uid() or has_org_role(organization_id, array['owner', 'admin']));

-- ============================================================================
-- RECREATE ORGANIZATIONS POLICIES
-- ============================================================================
drop policy if exists "Users can view their organizations" on public.organizations;
create policy "Users can view their organizations"
on public.organizations for select
using (is_org_member(id));

drop policy if exists "Owners and admins can update organizations" on public.organizations;
create policy "Owners and admins can update organizations"
on public.organizations for update
using (has_org_role(id, array['owner', 'admin']));

drop policy if exists "Only owners can delete organizations" on public.organizations;
create policy "Only owners can delete organizations"
on public.organizations for delete
using (has_org_role(id, array['owner']));

-- ============================================================================
-- RECREATE PRODUCTS POLICIES
-- ============================================================================
drop policy if exists "Users can view their organization's products" on public.products;
create policy "Users can view their organization's products"
on public.products for select
using (is_org_member(organization_id));

drop policy if exists "Owners and admins can create products" on public.products;
create policy "Owners and admins can create products"
on public.products for insert
with check (has_org_role(organization_id, array['owner', 'admin']));

drop policy if exists "Owners and admins can update products" on public.products;
create policy "Owners and admins can update products"
on public.products for update
using (has_org_role(organization_id, array['owner', 'admin']));

drop policy if exists "Only owners can delete products" on public.products;
create policy "Only owners can delete products"
on public.products for delete
using (has_org_role(organization_id, array['owner']));

-- ============================================================================
-- RECREATE SCHEMA TABLES & FIELDS POLICIES
-- ============================================================================
drop policy if exists "Users can view schema tables" on public.schema_tables;
create policy "Users can view schema tables"
on public.schema_tables for select
using (is_org_member(product_id_to_org_id(product_id)));

drop policy if exists "Owners and admins can manage schema tables" on public.schema_tables;
create policy "Owners and admins can manage schema tables"
on public.schema_tables for all
using (has_org_role(product_id_to_org_id(product_id), array['owner', 'admin']));

drop policy if exists "Users can view schema fields" on public.schema_fields;
create policy "Users can view schema fields"
on public.schema_fields for select
using (
  exists (
    select 1 from public.schema_tables st
    where st.id = schema_table_id
    and is_org_member(product_id_to_org_id(st.product_id))
  )
);

drop policy if exists "Owners and admins can manage schema fields" on public.schema_fields;
create policy "Owners and admins can manage schema fields"
on public.schema_fields for all
using (
  exists (
    select 1 from public.schema_tables st
    where st.id = schema_table_id
    and has_org_role(product_id_to_org_id(st.product_id), array['owner', 'admin'])
  )
);
