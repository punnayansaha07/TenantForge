import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { SupabaseService } from '../common/supabase.service';
import { CreateOrganizationDto, InviteMemberDto } from './dto';

@Injectable()
export class OrganizationsService {
    constructor(private supabaseService: SupabaseService) { }

    async getUserOrganizations(accessToken: string) {
        const supabase = this.supabaseService.getUserClient(accessToken);

        const { data, error } = await supabase
            .from('organizations')
            .select(`
        *,
        organization_members!inner(role),
        subscriptions(plan, status)
      `);

        if (error) throw new Error(error.message);
        return data;
    }

    async getOrganization(organizationId: string, accessToken: string) {
        const supabase = this.supabaseService.getUserClient(accessToken);

        const { data, error } = await supabase
            .from('organizations')
            .select(`
        *,
        organization_members(
          user_id,
          role,
          created_at
        ),
        subscriptions(*)
      `)
            .eq('id', organizationId)
            .single();

        if (error) throw new NotFoundException('Organization not found');
        return data;
    }

    async createOrganization(dto: CreateOrganizationDto, userId: string, accessToken: string) {
        const supabase = this.supabaseService.getUserClient(accessToken);

        // Create organization
        const { data: org, error: orgError } = await supabase
            .from('organizations')
            .insert({
                name: dto.name,
                slug: dto.slug,
            })
            .select()
            .single();

        if (orgError) throw new Error(orgError.message);

        // Add creator as owner (RLS policy allows this)
        const { error: memberError } = await supabase
            .from('organization_members')
            .insert({
                organization_id: org.id,
                user_id: userId,
                role: 'owner',
            });

        if (memberError) throw new Error(memberError.message);

        // Create free subscription
        const { error: subError } = await supabase
            .from('subscriptions')
            .insert({
                organization_id: org.id,
                plan: 'free',
                status: 'trialing',
                trial_ends_at: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString(),
            });

        if (subError) throw new Error(subError.message);

        return org;
    }

    async inviteMember(
        organizationId: string,
        dto: InviteMemberDto,
        invitedBy: string,
        accessToken: string,
    ) {
        const supabase = this.supabaseService.getUserClient(accessToken);

        // Check if user has permission (RLS will enforce this)
        const token = Math.random().toString(36).substring(2, 15) +
            Math.random().toString(36).substring(2, 15);

        const { data, error } = await supabase
            .from('invites')
            .insert({
                organization_id: organizationId,
                email: dto.email,
                role: dto.role,
                invited_by: invitedBy,
                token,
                expires_at: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
            })
            .select()
            .single();

        if (error) {
            if (error.code === '23505') {
                throw new Error('User already invited or is a member');
            }
            throw new ForbiddenException('Cannot invite member');
        }

        return { ...data, invite_link: `${process.env.FRONTEND_URL}/invite/${token}` };
    }

    async acceptInvite(token: string, accessToken: string) {
        const supabase = this.supabaseService.getUserClient(accessToken);

        const { data, error } = await supabase.rpc('accept_invite', {
            invite_token: token,
        });

        if (error) throw new Error(error.message);
        return data;
    }

    async removeMember(
        organizationId: string,
        userId: string,
        accessToken: string,
    ) {
        const supabase = this.supabaseService.getUserClient(accessToken);

        const { error } = await supabase
            .from('organization_members')
            .delete()
            .eq('organization_id', organizationId)
            .eq('user_id', userId);

        if (error) throw new ForbiddenException('Cannot remove member');
        return { success: true };
    }
}
