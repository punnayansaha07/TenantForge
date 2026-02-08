import {
    Controller,
    Get,
    Post,
    Put,
    Param,
    UseGuards,
    Query,
} from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { AuthGuard } from '../common/guards/auth.guard';
import { CurrentUser } from '../common/decorators/user.decorator';
import { RealtimeService } from './realtime.service';

@ApiTags('realtime')
@Controller('realtime')
@UseGuards(AuthGuard)
@ApiBearerAuth()
export class RealtimeController {
    constructor(private realtimeService: RealtimeService) { }

    @Get('notifications')
    @ApiOperation({ summary: 'Get user notifications' })
    async getNotifications(
        @CurrentUser() user: any,
        @Query('limit') limit?: number,
    ) {
        return this.realtimeService.getUserNotifications(user.id, limit);
    }

    @Put('notifications/:id/read')
    @ApiOperation({ summary: 'Mark notification as read' })
    async markAsRead(@Param('id') id: string, @CurrentUser() user: any) {
        return this.realtimeService.markNotificationAsRead(id, user.id);
    }

    @Post('notifications/read-all')
    @ApiOperation({ summary: 'Mark all notifications as read' })
    async markAllAsRead(@CurrentUser() user: any) {
        return this.realtimeService.markAllAsRead(user.id);
    }
}
