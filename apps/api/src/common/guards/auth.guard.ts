import {
    Injectable,
    CanActivate,
    ExecutionContext,
    UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createClient } from '@supabase/supabase-js';

@Injectable()
export class AuthGuard implements CanActivate {
    constructor(private configService: ConfigService) { }

    async canActivate(context: ExecutionContext): Promise<boolean> {
        const request = context.switchToHttp().getRequest();
        const authHeader = request.headers.authorization;

        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            throw new UnauthorizedException('Missing or invalid authorization header');
        }

        const token = authHeader.substring(7);

        try {
            const supabaseUrl = this.configService.get<string>('SUPABASE_URL');
            const supabaseAnonKey = this.configService.get<string>('SUPABASE_ANON_KEY');

            if (!supabaseUrl || !supabaseAnonKey) {
                throw new UnauthorizedException('Supabase configuration is missing');
            }

            const supabase = createClient(supabaseUrl, supabaseAnonKey);

            const { data: { user }, error } = await supabase.auth.getUser(token);

            if (error || !user) {
                throw new UnauthorizedException('Invalid token');
            }

            // Attach user and token to request
            request.user = user;
            request.accessToken = token;

            return true;
        } catch (error) {
            throw new UnauthorizedException('Authentication failed');
        }
    }
}
