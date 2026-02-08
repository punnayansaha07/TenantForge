import { Injectable } from '@nestjs/common';
import { SupabaseService } from '../common/supabase.service';

export interface CreateNotificationDto {
    organizationId: string;
    userId: string;
    type: string;
    title: string;
    message?: string;
    data?: any;
}

@Injectable()
export class RealtimeService {
    constructor(private supabaseService: SupabaseService) { }

    async createNotification(dto: CreateNotificationDto) {
        const supabase = this.supabaseService.getServiceClient();

        const { data, error } = await supabase.rpc('create_notification', {
            p_organization_id: dto.organizationId,
            p_user_id: dto.userId,
            p_type: dto.type,
            p_title: dto.title,
            p_message: dto.message,
            p_data: dto.data,
        });

        if (error) throw new Error(error.message);
        return data;
    }

    async notifyOrganizationMembers(
        organizationId: string,
        type: string,
        title: string,
        message?: string,
        data?: any,
        excludeUserId?: string,
    ) {
        const supabase = this.supabaseService.getServiceClient();

        // Get all organization members
        const { data: members, error } = await supabase
            .from('organization_members')
            .select('user_id')
            .eq('organization_id', organizationId);

        if (error) throw new Error(error.message);

        // Create notifications for all members (except excluded user)
        const notifications = members
            .filter((m) => m.user_id !== excludeUserId)
            .map((m) =>
                this.createNotification({
                    organizationId,
                    userId: m.user_id,
                    type,
                    title,
                    message,
                    data,
                }),
            );

        await Promise.all(notifications);
    }

    async getUserNotifications(userId: string, limit = 50) {
        const supabase = this.supabaseService.getServiceClient();

        const { data, error } = await supabase
            .from('notifications')
            .select('*')
            .eq('user_id', userId)
            .order('created_at', { ascending: false })
            .limit(limit);

        if (error) throw new Error(error.message);
        return data;
    }

    async markNotificationAsRead(notificationId: string, userId: string) {
        const supabase = this.supabaseService.getServiceClient();

        const { error } = await supabase
            .from('notifications')
            .update({ read: true })
            .eq('id', notificationId)
            .eq('user_id', userId);

        if (error) throw new Error(error.message);
        return { success: true };
    }

    async markAllAsRead(userId: string) {
        const supabase = this.supabaseService.getServiceClient();

        const { error } = await supabase
            .from('notifications')
            .update({ read: true })
            .eq('user_id', userId)
            .eq('read', false);

        if (error) throw new Error(error.message);
        return { success: true };
    }
}
