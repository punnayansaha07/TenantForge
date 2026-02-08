import { Controller, Post, Get, Body, Param, UseGuards } from '@nestjs/common';
import { BackupService } from './backup.service';
import { AuthGuard } from '../common/guards/auth.guard';

@Controller('products/:productId/backups')
@UseGuards(AuthGuard)
export class BackupController {
    constructor(private readonly backupService: BackupService) { }

    @Post('schedule')
    async scheduleBackup(
        @Param('productId') productId: string,
        @Body('schedule') schedule: 'daily' | 'weekly',
    ) {
        return this.backupService.scheduleBackup(productId, schedule);
    }

    @Get()
    async listBackups(@Param('productId') productId: string) {
        return this.backupService.listBackups(productId);
    }

    @Post(':backupId/restore')
    async restoreBackup(
        @Param('productId') productId: string,
        @Param('backupId') backupId: string,
    ) {
        return this.backupService.restoreBackup(productId, backupId);
    }
}
