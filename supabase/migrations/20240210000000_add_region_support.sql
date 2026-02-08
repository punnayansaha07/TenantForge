-- Migration to add region support to products table
ALTER TABLE public.products 
ADD COLUMN IF NOT EXISTS supabase_region text NOT NULL DEFAULT 'us-east-1';

CREATE INDEX IF NOT EXISTS idx_products_region ON public.products(supabase_region);
