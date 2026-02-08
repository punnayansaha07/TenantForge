-- Enable Row Level Security on all tables
alter table public.organizations enable row level security;
alter table public.organization_members enable row level security;
alter table public.subscriptions enable row level security;
alter table public.projects enable row level security;
alter table public.invites enable row level security;

-- ============================================================================
-- ORGANIZATIONS POLICIES
-- ============================================================================

-- Users can view organizations they are members of
create policy "Users can view their organizations"
on public.organizations for select
using (
  id in (
    select organization_id 
    from public.organization_members 
    where user_id = auth.uid()
  )
);

-- Users can create organizations (will become owner via trigger)
create policy "Authenticated users can create organizations"
on public.organizations for insert
with check (auth.uid() is not null);

-- Only owners and admins can update organizations
create policy "Owners and admins can update organizations"
on public.organizations for update
using (
  id in (
    select organization_id 
    from public.organization_members 
    where user_id = auth.uid() 
    and role in ('owner', 'admin')
  )
);

-- Only owners can delete organizations
create policy "Only owners can delete organizations"
on public.organizations for delete
using (
  id in (
    select organization_id 
    from public.organization_members 
    where user_id = auth.uid() 
    and role = 'owner'
  )
);

-- ============================================================================
-- ORGANIZATION_MEMBERS POLICIES
-- ============================================================================

-- Users can view members of organizations they belong to
create policy "Users can view members of their organizations"
on public.organization_members for select
using (
  organization_id in (
    select organization_id 
    from public.organization_members 
    where user_id = auth.uid()
  )
);

-- Owners and admins can add members (via invites)
create policy "Owners and admins can add members"
on public.organization_members for insert
with check (
  organization_id in (
    select organization_id 
    from public.organization_members 
    where user_id = auth.uid() 
    and role in ('owner', 'admin')
  )
);

-- Owners and admins can update member roles (except owner role)
create policy "Owners and admins can update member roles"
on public.organization_members for update
using (
  organization_id in (
    select organization_id 
    from public.organization_members 
    where user_id = auth.uid() 
    and role in ('owner', 'admin')
  )
)
with check (
  -- Prevent changing owner role
  role != 'owner' or user_id = auth.uid()
);

-- Owners and admins can remove members, users can remove themselves
create policy "Owners and admins can remove members"
on public.organization_members for delete
using (
  user_id = auth.uid() -- Users can leave
  or organization_id in (
    select organization_id 
    from public.organization_members 
    where user_id = auth.uid() 
    and role in ('owner', 'admin')
  )
);

-- ============================================================================
-- SUBSCRIPTIONS POLICIES
-- ============================================================================

-- Users can view subscriptions of their organizations
create policy "Users can view their organization subscriptions"
on public.subscriptions for select
using (
  organization_id in (
    select organization_id 
    from public.organization_members 
    where user_id = auth.uid()
  )
);

-- Only owners and admins can update subscriptions
create policy "Owners and admins can update subscriptions"
on public.subscriptions for update
using (
  organization_id in (
    select organization_id 
    from public.organization_members 
    where user_id = auth.uid() 
    and role in ('owner', 'admin')
  )
);

-- System can insert subscriptions (via triggers or service role)
create policy "System can insert subscriptions"
on public.subscriptions for insert
with check (true);

-- ============================================================================
-- PROJECTS POLICIES
-- ============================================================================

-- Users can view projects from their organizations
create policy "Users can view organization projects"
on public.projects for select
using (
  organization_id in (
    select organization_id 
    from public.organization_members 
    where user_id = auth.uid()
  )
);

-- Members and above can create projects
create policy "Members can create projects"
on public.projects for insert
with check (
  organization_id in (
    select organization_id 
    from public.organization_members 
    where user_id = auth.uid() 
    and role in ('owner', 'admin', 'member')
  )
);

-- Members can update projects in their organization
create policy "Members can update projects"
on public.projects for update
using (
  organization_id in (
    select organization_id 
    from public.organization_members 
    where user_id = auth.uid() 
    and role in ('owner', 'admin', 'member')
  )
);

-- Admins and owners can delete projects
create policy "Admins can delete projects"
on public.projects for delete
using (
  organization_id in (
    select organization_id 
    from public.organization_members 
    where user_id = auth.uid() 
    and role in ('owner', 'admin')
  )
);

-- ============================================================================
-- INVITES POLICIES
-- ============================================================================

-- Users can view invites for their organizations
create policy "Users can view organization invites"
on public.invites for select
using (
  organization_id in (
    select organization_id 
    from public.organization_members 
    where user_id = auth.uid()
  )
  or email = (select email from auth.users where id = auth.uid())
);

-- Owners and admins can create invites
create policy "Owners and admins can create invites"
on public.invites for insert
with check (
  organization_id in (
    select organization_id 
    from public.organization_members 
    where user_id = auth.uid() 
    and role in ('owner', 'admin')
  )
);

-- Owners and admins can delete invites
create policy "Owners and admins can delete invites"
on public.invites for delete
using (
  organization_id in (
    select organization_id 
    from public.organization_members 
    where user_id = auth.uid() 
    and role in ('owner', 'admin')
  )
);

-- Anyone can update invites they were sent (to accept them)
create policy "Users can accept their invites"
on public.invites for update
using (
  email = (select email from auth.users where id = auth.uid())
  and accepted_at is null
  and expires_at > now()
);
