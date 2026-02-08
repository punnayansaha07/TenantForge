import { Module } from '@nestjs/common';
import { RealtimeController } from './realtime.controller';
import { RealtimeService } from './realtime.service';
import { SupabaseService } from '../common/supabase.service';

@Module({
    controllers: [RealtimeController],
    providers: [RealtimeService, SupabaseService],
    exports: [RealtimeService],
})
export class RealtimeModule { }
