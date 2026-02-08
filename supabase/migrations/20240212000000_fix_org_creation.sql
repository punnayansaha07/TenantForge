-- Function to create a new organization securely
-- This bypasses RLS to allow the creator to be assigned as 'owner' immediately

create or replace function public.create_new_organization(
  org_name text,
  org_slug text
)
returns json as $$
declare
  new_org_id uuid;
  user_id uuid;
begin
  -- Get current user ID
  user_id := auth.uid();
  
  if user_id is null then
    return json_build_object('success', false, 'error', 'Not authenticated');
  end if;

  -- Create organization
  insert into public.organizations (name, slug)
  values (org_name, org_slug)
  returning id into new_org_id;

  -- Make the user the owner
  insert into public.organization_members (organization_id, user_id, role)
  values (new_org_id, user_id, 'owner');

  -- Create a free subscription (optional, depending on business logic)
  insert into public.subscriptions (organization_id, plan, status, trial_ends_at)
  values (new_org_id, 'free', 'trialing', now() + interval '14 days');

  return json_build_object(
    'success', true, 
    'organization_id', new_org_id
  );
exception
  when unique_violation then
    return json_build_object('success', false, 'error', 'Slug already exists');
  when others then
    return json_build_object('success', false, 'error', SQLERRM);
end;
$$ language plpgsql security definer;
