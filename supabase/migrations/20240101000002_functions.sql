-- Function to create default organization for new users
create or replace function public.handle_new_user()
returns trigger as $$
declare
  new_org_id uuid;
begin
  -- Create a default organization for the new user
  insert into public.organizations (name, slug)
  values (
    coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1)) || '''s Organization',
    'org-' || substr(new.id::text, 1, 8)
  )
  returning id into new_org_id;

  -- Make the user the owner of their organization
  insert into public.organization_members (organization_id, user_id, role)
  values (new_org_id, new.id, 'owner');

  -- Create a free subscription for the organization
  insert into public.subscriptions (organization_id, plan, status, trial_ends_at)
  values (new_org_id, 'free', 'trialing', now() + interval '14 days');

  return new;
end;
$$ language plpgsql security definer;

-- Trigger to create default organization on user signup
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Function to validate subscription limits
create or replace function public.check_subscription_limit(
  org_id uuid,
  resource_type text
)
returns boolean as $$
declare
  current_plan text;
  current_count int;
  limit_count int;
begin
  -- Get current plan
  select plan into current_plan
  from public.subscriptions
  where organization_id = org_id;

  -- Define limits based on plan and resource type
  if resource_type = 'projects' then
    case current_plan
      when 'free' then limit_count := 3;
      when 'pro' then limit_count := 50;
      when 'enterprise' then limit_count := 999999;
      else limit_count := 0;
    end case;

    -- Count current projects
    select count(*) into current_count
    from public.projects
    where organization_id = org_id;
  elsif resource_type = 'members' then
    case current_plan
      when 'free' then limit_count := 3;
      when 'pro' then limit_count := 20;
      when 'enterprise' then limit_count := 999999;
      else limit_count := 0;
    end case;

    -- Count current members
    select count(*) into current_count
    from public.organization_members
    where organization_id = org_id;
  else
    return false;
  end if;

  return current_count < limit_count;
end;
$$ language plpgsql security definer;

-- Function to generate invite token
create or replace function public.generate_invite_token()
returns text as $$
begin
  return encode(gen_random_bytes(32), 'base64');
end;
$$ language plpgsql;

-- Function to accept invite
create or replace function public.accept_invite(invite_token text)
returns json as $$
declare
  invite_record record;
  user_email text;
begin
  -- Get current user email
  select email into user_email
  from auth.users
  where id = auth.uid();

  -- Find the invite
  select * into invite_record
  from public.invites
  where token = invite_token
    and email = user_email
    and accepted_at is null
    and expires_at > now();

  if not found then
    return json_build_object('success', false, 'error', 'Invalid or expired invite');
  end if;

  -- Check subscription limits
  if not public.check_subscription_limit(invite_record.organization_id, 'members') then
    return json_build_object('success', false, 'error', 'Organization has reached member limit');
  end if;

  -- Add user to organization
  insert into public.organization_members (organization_id, user_id, role)
  values (invite_record.organization_id, auth.uid(), invite_record.role)
  on conflict (organization_id, user_id) do nothing;

  -- Mark invite as accepted
  update public.invites
  set accepted_at = now()
  where id = invite_record.id;

  return json_build_object(
    'success', true,
    'organization_id', invite_record.organization_id
  );
end;
$$ language plpgsql security definer;
