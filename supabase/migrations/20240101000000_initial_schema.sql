-- Enable UUID extension
create extension if not exists "uuid-ossp";

-- Create organizations table
create table public.organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text unique not null,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Create organization_members table
create table public.organization_members (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid references public.organizations(id) on delete cascade not null,
  user_id uuid references auth.users(id) on delete cascade not null,
  role text check (role in ('owner', 'admin', 'member', 'read_only')) not null default 'member',
  created_at timestamptz default now(),
  updated_at timestamptz default now(),
  unique(organization_id, user_id)
);

-- Create subscriptions table
create table public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid references public.organizations(id) on delete cascade unique not null,
  stripe_customer_id text unique,
  stripe_subscription_id text unique,
  plan text check (plan in ('free', 'pro', 'enterprise')) not null default 'free',
  status text check (status in ('active', 'trialing', 'past_due', 'canceled', 'incomplete')) not null default 'trialing',
  seats int not null default 1,
  trial_ends_at timestamptz,
  current_period_start timestamptz,
  current_period_end timestamptz,
  cancel_at_period_end boolean default false,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Create projects table (example business logic)
create table public.projects (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid references public.organizations(id) on delete cascade not null,
  name text not null,
  description text,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Create invites table
create table public.invites (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid references public.organizations(id) on delete cascade not null,
  email text not null,
  role text check (role in ('admin', 'member', 'read_only')) not null default 'member',
  invited_by uuid references auth.users(id) on delete set null,
  token text unique not null,
  expires_at timestamptz not null,
  accepted_at timestamptz,
  created_at timestamptz default now(),
  unique(organization_id, email)
);

-- Create indexes for performance
create index idx_org_members_user_id on public.organization_members(user_id);
create index idx_org_members_org_id on public.organization_members(organization_id);
create index idx_projects_org_id on public.projects(organization_id);
create index idx_invites_token on public.invites(token);
create index idx_invites_email on public.invites(email);

-- Create updated_at trigger function
create or replace function public.handle_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

-- Add updated_at triggers
create trigger set_updated_at before update on public.organizations
  for each row execute function public.handle_updated_at();

create trigger set_updated_at before update on public.organization_members
  for each row execute function public.handle_updated_at();

create trigger set_updated_at before update on public.subscriptions
  for each row execute function public.handle_updated_at();

create trigger set_updated_at before update on public.projects
  for each row execute function public.handle_updated_at();
