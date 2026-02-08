-- Stores backup configurations and history
create table public.backup_configurations (
  id uuid primary key default gen_random_uuid(),
  product_id uuid references public.products(id) on delete cascade not null unique,
  schedule text check (schedule in ('daily', 'weekly')) not null,
  retention_days integer default 30,
  last_backup_at timestamptz,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Stores backup history/metadata
create table public.backup_history (
  id uuid primary key default gen_random_uuid(),
  product_id uuid references public.products(id) on delete cascade not null,
  backup_id text not null, -- ID from Supabase
  size_bytes bigint,
  status text not null,
  created_at timestamptz default now()
);
