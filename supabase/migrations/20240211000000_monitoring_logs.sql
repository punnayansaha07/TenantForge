-- Create a table for tenant monitoring logs
CREATE TABLE IF NOT EXISTS public.tenant_monitoring_logs (
    id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
    product_id uuid REFERENCES public.products(id) ON DELETE SET NULL,
    organization_id uuid REFERENCES public.organizations(id) ON DELETE SET NULL,
    operation text NOT NULL, -- e.g., 'create_product', 'update_schema', 'backup'
    resource text, -- e.g., 'products', 'schema', 'backups'
    status text NOT NULL, -- 'success', 'failure'
    duration_ms integer, -- Duration in milliseconds
    metadata jsonb DEFAULT '{}'::jsonb, -- Additional context
    created_at timestamptz DEFAULT now()
);

-- Index for querying logs by product and time
CREATE INDEX IF NOT EXISTS idx_tenant_monitoring_logs_product_id ON public.tenant_monitoring_logs(product_id);
CREATE INDEX IF NOT EXISTS idx_tenant_monitoring_logs_created_at ON public.tenant_monitoring_logs(created_at);
