-- Migration: Products and Credentials Storage
-- This migration creates the foundation for multi-tenant platform where founders
-- can register their products with their own Supabase and Stripe credentials

-- ============================================================================
-- PRODUCTS TABLE
-- ============================================================================
-- Stores founder products with their third-party service credentials
create table public.products (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid references public.organizations(id) on delete cascade not null,
  
  -- Product identity
  name text not null,
  slug text unique not null,
  description text,
  
  -- Supabase credentials (encrypted at application layer)
  supabase_url text not null,
  supabase_anon_key_encrypted text not null,
  supabase_service_key_encrypted text not null,
  supabase_region text not null default 'us-east-1',
  
  -- Stripe credentials (encrypted at application layer)
  stripe_secret_key_encrypted text not null,
  stripe_webhook_secret_encrypted text,
  stripe_publishable_key text, -- Not sensitive, can be stored plain
  
  -- Product status
  status text check (status in ('active', 'suspended', 'deleted')) not null default 'active',
  
  -- Credential validation
  credentials_validated_at timestamptz,
  last_connection_test_at timestamptz,
  connection_status text check (connection_status in ('healthy', 'degraded', 'failed')) default 'healthy',
  
  -- Metadata
  created_at timestamptz default now(),
  updated_at timestamptz default now(),
  
  -- Constraints
  unique(organization_id, slug)
);

-- ============================================================================
-- PRODUCT PRICING TABLE
-- ============================================================================
-- Stores Stripe price IDs for each product's subscription plans
create table public.product_pricing (
  id uuid primary key default gen_random_uuid(),
  product_id uuid references public.products(id) on delete cascade not null,
  
  -- Plan configuration
  plan_name text not null, -- e.g., 'free', 'pro', 'enterprise'
  stripe_price_id text not null,
  
  -- Plan metadata
  display_name text not null,
  description text,
  price_amount integer, -- in cents
  price_currency text default 'usd',
  billing_interval text check (billing_interval in ('month', 'year')),
  
  -- Features (JSONB for flexibility)
  features jsonb default '[]'::jsonb,
  
  -- Status
  is_active boolean default true,
  
  created_at timestamptz default now(),
  updated_at timestamptz default now(),
  
  unique(product_id, plan_name)
);

-- ============================================================================
-- PRODUCT BACKUPS TABLE
-- ============================================================================
-- Stores metadata about platform-managed backups
create table public.product_backups (
  id uuid primary key default gen_random_uuid(),
  product_id uuid references public.products(id) on delete cascade not null,
  
  -- Backup details
  backup_id text not null, -- Supabase backup ID
  backup_type text check (backup_type in ('manual', 'scheduled')) not null,
  schedule_type text check (schedule_type in ('daily', 'weekly')),
  
  -- Status
  status text check (status in ('pending', 'in_progress', 'completed', 'failed')) not null default 'pending',
  
  -- Metadata
  size_bytes bigint,
  started_at timestamptz default now(),
  completed_at timestamptz,
  error_message text,
  
  -- Retention
  expires_at timestamptz, -- Auto-delete after this date
  
  created_at timestamptz default now()
);

-- ============================================================================
-- INDEXES
-- ============================================================================
create index idx_products_org_id on public.products(organization_id);
create index idx_products_slug on public.products(slug);
create index idx_products_status on public.products(status);
create index idx_products_region on public.products(supabase_region);

create index idx_product_pricing_product_id on public.product_pricing(product_id);
create index idx_product_pricing_active on public.product_pricing(is_active) where is_active = true;

create index idx_product_backups_product_id on public.product_backups(product_id);
create index idx_product_backups_status on public.product_backups(status);
create index idx_product_backups_expires on public.product_backups(expires_at);

-- ============================================================================
-- UPDATED_AT TRIGGERS
-- ============================================================================
create trigger set_updated_at before update on public.products
  for each row execute function public.handle_updated_at();

create trigger set_updated_at before update on public.product_pricing
  for each row execute function public.handle_updated_at();

-- ============================================================================
-- AUDIT LOG TABLE
-- ============================================================================
-- Track all credential access for security auditing
create table public.credential_audit_log (
  id uuid primary key default gen_random_uuid(),
  product_id uuid references public.products(id) on delete cascade not null,
  user_id uuid references auth.users(id) on delete set null,
  
  -- Action details
  action text check (action in ('view', 'update', 'validate', 'rotate')) not null,
  credential_type text check (credential_type in ('supabase', 'stripe')) not null,
  
  -- Context
  ip_address inet,
  user_agent text,
  
  -- Result
  success boolean not null,
  error_message text,
  
  created_at timestamptz default now()
);

create index idx_audit_log_product_id on public.credential_audit_log(product_id);
create index idx_audit_log_user_id on public.credential_audit_log(user_id);
create index idx_audit_log_created_at on public.credential_audit_log(created_at);
