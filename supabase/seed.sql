-- Seed data for development and testing
-- This file is safe to run multiple times (uses ON CONFLICT)

-- Create test organizations
insert into public.organizations (id, name, slug) values
  ('00000000-0000-0000-0000-000000000001', 'Acme Corporation', 'acme-corp'),
  ('00000000-0000-0000-0000-000000000002', 'TechStart Inc', 'techstart-inc'),
  ('00000000-0000-0000-0000-000000000003', 'Global Enterprises', 'global-ent')
on conflict (id) do nothing;

-- Create test subscriptions
insert into public.subscriptions (organization_id, plan, status, seats, trial_ends_at) values
  ('00000000-0000-0000-0000-000000000001', 'pro', 'active', 10, null),
  ('00000000-0000-0000-0000-000000000002', 'free', 'trialing', 3, now() + interval '14 days'),
  ('00000000-0000-0000-0000-000000000003', 'enterprise', 'active', 100, null)
on conflict (organization_id) do nothing;

-- Create test projects
insert into public.projects (organization_id, name, description) values
  ('00000000-0000-0000-0000-000000000001', 'Website Redesign', 'Complete overhaul of company website'),
  ('00000000-0000-0000-0000-000000000001', 'Mobile App', 'iOS and Android mobile application'),
  ('00000000-0000-0000-0000-000000000002', 'MVP Development', 'Build minimum viable product'),
  ('00000000-0000-0000-0000-000000000003', 'Enterprise Platform', 'Large-scale enterprise solution')
on conflict do nothing;
