-- Migration: Add DB Password support for Automated Bootstrapping
alter table public.products
add column if not exists supabase_db_password_encrypted text;

comment on column public.products.supabase_db_password_encrypted is 'Encrypted database password for direct PG operations (bootstrapping).';
