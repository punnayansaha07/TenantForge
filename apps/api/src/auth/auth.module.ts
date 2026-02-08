import { Module } from '@nestjs/common';
import { AuthController } from './auth.controller';
import { SupabaseService } from '../common/supabase.service';

@Module({
    controllers: [AuthController],
    providers: [SupabaseService],
    exports: [SupabaseService],
})
export class AuthModule { }
