-- Enable Realtime for tables
-- This allows clients to subscribe to changes

-- Enable Realtime on projects table
alter publication supabase_realtime add table projects;

-- Enable Realtime on organization_members table (for presence)
alter publication supabase_realtime add table organization_members;

-- Create notifications table for real-time notifications
create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid references public.organizations(id) on delete cascade not null,
  user_id uuid references auth.users(id) on delete cascade not null,
  type text not null, -- 'invite', 'project_created', 'member_joined', etc.
  title text not null,
  message text,
  data jsonb,
  read boolean default false,
  created_at timestamptz default now()
);

-- Create index for performance
create index idx_notifications_user_id on public.notifications(user_id);
create index idx_notifications_org_id on public.notifications(organization_id);
create index idx_notifications_read on public.notifications(read);

-- Enable RLS on notifications
alter table public.notifications enable row level security;

-- Users can view their own notifications
create policy "users_read_own_notifications"
on public.notifications for select
using (user_id = auth.uid());

-- Users can mark their own notifications as read
create policy "users_update_own_notifications"
on public.notifications for update
using (user_id = auth.uid())
with check (user_id = auth.uid());

-- System can insert notifications (via service role)
create policy "system_insert_notifications"
on public.notifications for insert
with check (true);

-- Enable Realtime on notifications
alter publication supabase_realtime add table notifications;

-- Create presence table for tracking online users
create table public.user_presence (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  organization_id uuid references public.organizations(id) on delete cascade not null,
  status text check (status in ('online', 'away', 'offline')) default 'online',
  last_seen timestamptz default now(),
  metadata jsonb,
  unique(user_id, organization_id)
);

-- Create index for performance
create index idx_presence_org_id on public.user_presence(organization_id);
create index idx_presence_status on public.user_presence(status);

-- Enable RLS on presence
alter table public.user_presence enable row level security;

-- Users can view presence in their organizations
create policy "org_members_read_presence"
on public.user_presence for select
using (
  organization_id in (
    select organization_id 
    from public.organization_members 
    where user_id = auth.uid()
  )
);

-- Users can update their own presence
create policy "users_update_own_presence"
on public.user_presence for insert
with check (user_id = auth.uid());

create policy "users_update_presence"
on public.user_presence for update
using (user_id = auth.uid())
with check (user_id = auth.uid());

-- Enable Realtime on presence
alter publication supabase_realtime add table user_presence;

-- Function to create notification
create or replace function public.create_notification(
  p_organization_id uuid,
  p_user_id uuid,
  p_type text,
  p_title text,
  p_message text default null,
  p_data jsonb default null
)
returns uuid as $$
declare
  notification_id uuid;
begin
  insert into public.notifications (
    organization_id,
    user_id,
    type,
    title,
    message,
    data
  ) values (
    p_organization_id,
    p_user_id,
    p_type,
    p_title,
    p_message,
    p_data
  )
  returning id into notification_id;
  
  return notification_id;
end;
$$ language plpgsql security definer;

-- Function to update user presence
create or replace function public.update_presence(
  p_organization_id uuid,
  p_status text default 'online',
  p_metadata jsonb default null
)
returns void as $$
begin
  insert into public.user_presence (
    user_id,
    organization_id,
    status,
    metadata,
    last_seen
  ) values (
    auth.uid(),
    p_organization_id,
    p_status,
    p_metadata,
    now()
  )
  on conflict (user_id, organization_id)
  do update set
    status = excluded.status,
    metadata = excluded.metadata,
    last_seen = now();
end;
$$ language plpgsql security definer;

-- Trigger to notify members when a new project is created
create or replace function public.notify_project_created()
returns trigger as $$
declare
  member_record record;
  creator_name text;
begin
  -- Get creator name
  select coalesce(raw_user_meta_data->>'full_name', email)
  into creator_name
  from auth.users
  where id = new.created_by;

  -- Notify all organization members except creator
  for member_record in
    select user_id
    from public.organization_members
    where organization_id = new.organization_id
    and user_id != new.created_by
  loop
    perform public.create_notification(
      new.organization_id,
      member_record.user_id,
      'project_created',
      'New Project Created',
      creator_name || ' created a new project: ' || new.name,
      jsonb_build_object('project_id', new.id, 'project_name', new.name)
    );
  end loop;

  return new;
end;
$$ language plpgsql security definer;

create trigger on_project_created
  after insert on public.projects
  for each row execute function public.notify_project_created();

-- Trigger to notify user when invited to organization
create or replace function public.notify_member_invited()
returns trigger as $$
declare
  org_name text;
  inviter_name text;
begin
  -- Get organization name
  select name into org_name
  from public.organizations
  where id = new.organization_id;

  -- Get inviter name
  select coalesce(raw_user_meta_data->>'full_name', email)
  into inviter_name
  from auth.users
  where id = new.invited_by;

  -- Note: We can't create notification here because the invited user
  -- might not exist yet. This should be handled in the application
  -- when the invite is accepted.

  return new;
end;
$$ language plpgsql security definer;
