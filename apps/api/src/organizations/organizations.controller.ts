import {
    Controller,
    Get,
    Post,
    Delete,
    Body,
    Param,
    UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { AuthGuard } from '../common/guards/auth.guard';
import { CurrentUser, AccessToken } from '../common/decorators/user.decorator';
import { OrganizationsService } from './organizations.service';
import { CreateOrganizationDto, InviteMemberDto } from './dto';

@ApiTags('organizations')
@Controller('organizations')
@UseGuards(AuthGuard)
@ApiBearerAuth()
export class OrganizationsController {
    constructor(private organizationsService: OrganizationsService) { }

    @Get()
    @ApiOperation({ summary: 'Get all organizations for current user' })
    async getUserOrganizations(@AccessToken() accessToken: string) {
        return this.organizationsService.getUserOrganizations(accessToken);
    }

    @Get(':id')
    @ApiOperation({ summary: 'Get organization by ID' })
    async getOrganization(
        @Param('id') id: string,
        @AccessToken() accessToken: string,
    ) {
        return this.organizationsService.getOrganization(id, accessToken);
    }

    @Post()
    @ApiOperation({ summary: 'Create a new organization' })
    async createOrganization(
        @Body() dto: CreateOrganizationDto,
        @CurrentUser() user: any,
        @AccessToken() accessToken: string,
    ) {
        return this.organizationsService.createOrganization(dto, user.id, accessToken);
    }

    @Post(':id/invite')
    @ApiOperation({ summary: 'Invite a member to organization' })
    async inviteMember(
        @Param('id') id: string,
        @Body() dto: InviteMemberDto,
        @CurrentUser() user: any,
        @AccessToken() accessToken: string,
    ) {
        return this.organizationsService.inviteMember(id, dto, user.id, accessToken);
    }

    @Post('accept-invite/:token')
    @ApiOperation({ summary: 'Accept an organization invite' })
    async acceptInvite(
        @Param('token') token: string,
        @AccessToken() accessToken: string,
    ) {
        return this.organizationsService.acceptInvite(token, accessToken);
    }

    @Delete(':orgId/members/:userId')
    @ApiOperation({ summary: 'Remove a member from organization' })
    async removeMember(
        @Param('orgId') orgId: string,
        @Param('userId') userId: string,
        @AccessToken() accessToken: string,
    ) {
        return this.organizationsService.removeMember(orgId, userId, accessToken);
    }
}
