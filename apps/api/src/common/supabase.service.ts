import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createClient, SupabaseClient } from '@supabase/supabase-js';

@Injectable()
export class SupabaseService {
    private supabaseClient: SupabaseClient;
    private supabaseServiceClient: SupabaseClient;

    constructor(private configService: ConfigService) {
        const supabaseUrl = this.configService.get<string>('SUPABASE_URL');
        const supabaseAnonKey = this.configService.get<string>('SUPABASE_ANON_KEY');
        const supabaseServiceKey = this.configService.get<string>('SUPABASE_SERVICE_ROLE_KEY');

        if (!supabaseUrl || !supabaseAnonKey || !supabaseServiceKey) {
            throw new Error('Supabase environment variables are not configured');
        }

        // Client for user-scoped operations (respects RLS)
        this.supabaseClient = createClient(supabaseUrl, supabaseAnonKey);

        // Service client for admin operations (bypasses RLS)
        this.supabaseServiceClient = createClient(supabaseUrl, supabaseServiceKey);
    }

    /**
     * Get a Supabase client with the user's JWT token
     * This ensures RLS policies are enforced
     */
    getUserClient(accessToken: string): SupabaseClient {
        const supabaseUrl = this.configService.get<string>('SUPABASE_URL');
        const supabaseAnonKey = this.configService.get<string>('SUPABASE_ANON_KEY');

        if (!supabaseUrl || !supabaseAnonKey) {
            throw new Error('Supabase environment variables are not configured');
        }

        return createClient(supabaseUrl, supabaseAnonKey, {
            global: {
                headers: {
                    Authorization: `Bearer ${accessToken}`,
                },
            },
        });
    }

    /**
     * Get the service role client (bypasses RLS)
     * Use with extreme caution - only for admin operations
     */
    getServiceClient(): SupabaseClient {
        return this.supabaseServiceClient;
    }

    /**
     * Get the standard client (anon key)
     */
    getClient(): SupabaseClient {
        return this.supabaseClient;
    }
}
